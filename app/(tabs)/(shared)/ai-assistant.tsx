import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TextInput, 
  TouchableOpacity, 
  FlatList, 
  KeyboardAvoidingView, 
  Platform,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import Markdown from 'react-native-markdown-display';
import EventSource from 'react-native-sse';
import { supabase } from '../../../lib/supabase';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';

type Message = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at?: string;
  isError?: boolean;
};

export default function AIAssistantScreen() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string>('user');
  
  // Cloud Picker State
  const [showPickerModal, setShowPickerModal] = useState(false);
  const [cloudFiles, setCloudFiles] = useState<any[]>([]);
  const [loadingCloudFiles, setLoadingCloudFiles] = useState(false);

  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    fetchLatestChat();
  }, []);

  const fetchLatestChat = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      
      const role = profile?.role || 'user';
      setUserRole(role);

      const { data: chatData } = await supabase
        .from('owc_ai_chats')
        .select('id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (chatData) {
        setChatId(chatData.id);
        const { data: msgs } = await supabase
          .from('owc_ai_messages')
          .select('*')
          .eq('chat_id', chatData.id)
          .order('created_at', { ascending: true });
        
        if (msgs) {
          setMessages(msgs.filter(m => m.role !== 'system'));
        }
      }
    } catch (e) {
      console.log('No recent chat found', e);
    }
  };

  const handleClearChat = async () => {
    Alert.alert(
      "Clear Chat",
      "Are you sure you want to clear this conversation? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Clear", 
          style: "destructive",
          onPress: async () => {
            if (chatId) {
              await supabase.from('owc_ai_messages').delete().eq('chat_id', chatId);
              setMessages([]);
            }
          }
        }
      ]
    );
  };

  const pickDocument = async () => {
    setShowPickerModal(false);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        if (file.mimeType?.includes('text') || file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
           setInput((prev) => prev + `\n[Attached Local File: ${file.name}]\n`);
        } else {
           Alert.alert("File Attached", `Attached ${file.name}. (Note: Complex files like PDFs require backend text extraction).`);
           setInput((prev) => prev + `\n[Attached Local File: ${file.name}]\n`);
        }
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const loadCloudFiles = async () => {
    setShowPickerModal(true);
    setLoadingCloudFiles(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from('drive_items')
        .select('*')
        .eq('created_by', user.id)
        .eq('item_type', 'file')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setCloudFiles(data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingCloudFiles(false);
    }
  };

  const handleSelectCloudFile = (file: any) => {
    setShowPickerModal(false);
    setInput((prev) => prev + `\n[Attached Cloud File: ${file.name}]\n`);
  };

  const handleSend = async (messageText: string = input.trim()) => {
    if (!messageText || loading) return;

    // Remove any previous error messages before retrying
    const cleanMessages = messages.filter(m => !m.isError);
    
    const userMsg: Message = {
      id: Math.random().toString(36).substring(7),
      role: 'user',
      content: messageText
    };

    setMessages([...cleanMessages, userMsg]);
    setInput('');
    setLoading(true);

    try {
      let currentChatId = chatId;
      if (!currentChatId) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not logged in");
        
        const { data: newChat, error: chatErr } = await supabase
          .from('owc_ai_chats')
          .insert({ user_id: user.id })
          .select()
          .single();
          
        if (chatErr) throw chatErr;
        currentChatId = newChat.id;
        setChatId(newChat.id);
      }

      await supabase.from('owc_ai_messages').insert({
        chat_id: currentChatId,
        role: 'user',
        content: userMsg.content
      });

      const { data: { session } } = await supabase.auth.getSession();
      
      const assistantMsgId = Math.random().toString(36).substring(7);
      const assistantMsg: Message = {
        id: assistantMsgId,
        role: 'assistant',
        content: ''
      };

      setMessages(prev => [...prev, assistantMsg]);

      const functionUrl = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/owc-assistant`;
      const es = new EventSource(functionUrl, {
        headers: {
          Authorization: `Bearer ${session?.access_token || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        },
        method: 'POST',
        body: JSON.stringify({
          message: userMsg.content,
          chatId: currentChatId,
          departmentRole: userRole
        })
      });

      let fullReply = '';

      es.addEventListener('message', (event) => {
        if (!event.data) return;
        try {
          const chunk = JSON.parse(event.data);
          if (chunk.candidates?.[0]?.content?.parts?.[0]?.text) {
            fullReply += chunk.candidates[0].content.parts[0].text;
            setMessages(prev => prev.map(m => 
              m.id === assistantMsgId ? { ...m, content: fullReply } : m
            ));
          }
        } catch (e) {
          console.error("Error parsing stream chunk:", e);
        }
      });

      es.addEventListener('error', (event) => {
        es.removeAllEventListeners();
        es.close();
        setLoading(false);
        if (fullReply) {
          supabase.from('owc_ai_messages').insert({
            chat_id: currentChatId,
            role: 'assistant',
            content: fullReply
          }).then();
        } else {
          setMessages(prev => prev.map(m => 
            m.id === assistantMsgId ? { ...m, content: 'Error: Failed to communicate with AI.', isError: true } : m
          ));
        }
      });

      es.addEventListener('close', (event) => {
        es.removeAllEventListeners();
        es.close();
        setLoading(false);
        if (fullReply) {
          supabase.from('owc_ai_messages').insert({
            chat_id: currentChatId,
            role: 'assistant',
            content: fullReply
          }).then();
        }
      });

    } catch (err: any) {
      const errorMsg: Message = {
        id: Math.random().toString(36).substring(7),
        role: 'assistant',
        content: `Error: ${err.message || 'Failed to communicate with AI.'}`,
        isError: true,
      };
      setMessages(prev => [...prev, errorMsg]);
      setLoading(false);
    }
  };

  const handleCopy = async (content: string) => {
    await Clipboard.setStringAsync(content);
    Alert.alert("Copied", "Message copied to clipboard!");
  };

  const handleGeneratePDF = async (content: string) => {
    try {
      let formattedContent = content
        .replace(/\n/g, '<br>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/### (.*?)(<br>|$)/g, '<h3>$1</h3>')
        .replace(/## (.*?)(<br>|$)/g, '<h2>$1</h2>')
        .replace(/# (.*?)(<br>|$)/g, '<h1>$1</h1>');

      const htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #333; line-height: 1.6; }
              h1, h2, h3 { color: #003366; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
              th { background-color: #f8fafc; }
              .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #FFD700; padding-bottom: 20px; }
              .footer { margin-top: 60px; font-size: 12px; color: #888; text-align: center; }
            </style>
          </head>
          <body>
            <div class="header">
              <h2>Oyarifa Worship Centre</h2>
              <h3>Financial Statement (AI Generated)</h3>
            </div>
            <div>
              ${formattedContent}
            </div>
            <div class="footer">
              <p>Generated by OWC Management System AI Assistant on ${new Date().toLocaleDateString()}</p>
            </div>
          </body>
        </html>
      `;
      
      if (Platform.OS === 'web') {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(htmlContent);
          printWindow.document.close();
          printWindow.onload = () => {
             printWindow.focus();
             printWindow.print();
          };
        } else {
          Alert.alert('Error', 'Please allow popups to print the PDF');
        }
      } else {
        const { uri } = await Print.printToFileAsync({ html: htmlContent });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri);
        } else {
          Alert.alert('Error', 'Sharing is not available on this device');
        }
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to generate PDF');
    }
  };

  const renderMessage = ({ item, index }: { item: Message, index: number }) => {
    const isUser = item.role === 'user';
    
    if (item.isError) {
      // Find the last user message to retry
      const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
      return (
        <View style={styles.errorWrapper}>
          <Text style={styles.errorText}>{item.content}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => handleSend(lastUserMsg?.content)}>
             <Ionicons name="refresh" size={16} color="#EF4444" />
             <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={[styles.messageWrapper, isUser ? styles.messageWrapperUser : styles.messageWrapperAssistant]}>
        {!isUser && (
          <View style={styles.assistantAvatar}>
            <Ionicons name="sparkles" size={14} color="#FFF" />
          </View>
        )}
        <View style={[styles.messageBubble, isUser ? styles.messageBubbleUser : styles.messageBubbleAssistant]}>
          {isUser ? (
            <Text style={styles.messageTextUser}>
              {item.content}
            </Text>
          ) : (
            <Markdown style={markdownStyles}>
              {item.content}
            </Markdown>
          )}
          {!isUser && (
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => handleCopy(item.content)}>
                <Ionicons name="copy-outline" size={14} color="#64748B" />
                <Text style={styles.actionBtnText}>Copy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => handleGeneratePDF(item.content)}>
                <Ionicons name="document-text-outline" size={14} color="#64748B" />
                <Text style={styles.actionBtnText}>Export PDF</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>OWC Assistant</Text>
        <TouchableOpacity style={styles.iconBtn} onPress={handleClearChat}>
          <Ionicons name="trash-outline" size={22} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.chatContainer}>
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.chatList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <View style={styles.emptyAvatar}>
                  <Ionicons name="sparkles" size={40} color={DEEP_BLUE} />
                </View>
                <Text style={styles.emptyTitle}>How can I help you today?</Text>
                <Text style={styles.emptySubtitle}>
                  I can analyze data, manage events, or generate comprehensive reports based on your role.
                </Text>
                
                <View style={styles.suggestionsContainer}>
                  {[
                    "Give me a complete overview of my department",
                    "What are the upcoming events?",
                    "Analyze our recent metrics"
                  ].map((suggestion, index) => (
                    <TouchableOpacity 
                      key={index} 
                      style={styles.suggestionChip}
                      onPress={() => handleSend(suggestion)}
                    >
                      <Text style={styles.suggestionText}>{suggestion}</Text>
                      <Ionicons name="arrow-forward" size={14} color="#64748B" style={{ marginLeft: 6 }} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            }
          />

          {loading && (
            <View style={styles.typingIndicator}>
               <ActivityIndicator size="small" color={DEEP_BLUE} />
               <Text style={styles.typingText}>Analyzing ledger...</Text>
            </View>
          )}

          <View style={styles.inputWrapper}>
            <View style={styles.inputPill}>
              <TouchableOpacity style={styles.attachBtn} onPress={loadCloudFiles}>
                <Ionicons name="add" size={24} color="#64748B" />
              </TouchableOpacity>
              
              <TextInput
                style={styles.textInput}
                placeholder="Message Finance AI..."
                placeholderTextColor="#94A3B8"
                value={input}
                onChangeText={setInput}
                multiline
                maxLength={2000}
                autoCapitalize="sentences"
              />
              
              <TouchableOpacity 
                style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}
                onPress={() => handleSend(input.trim())}
                disabled={!input.trim() || loading}
              >
                <Ionicons name="arrow-up" size={18} color="#FFF" />
              </TouchableOpacity>
            </View>
            <Text style={styles.disclaimer}>AI can make mistakes. Verify important financial figures.</Text>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Attachment Picker Modal */}
      <Modal
        visible={showPickerModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPickerModal(false)}
      >
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowPickerModal(false)}>
          <View style={styles.pickerModalContent} onStartShouldSetResponder={() => true}>
            <Text style={styles.pickerTitle}>Attach File</Text>
            
            <TouchableOpacity style={styles.pickerOption} onPress={pickDocument}>
              <Ionicons name="phone-portrait-outline" size={24} color={DEEP_BLUE} />
              <Text style={styles.pickerOptionText}>Upload from Device</Text>
            </TouchableOpacity>

            <View style={styles.pickerDivider} />
            <Text style={styles.pickerSectionTitle}>Cloud Drive</Text>

            {loadingCloudFiles ? (
              <ActivityIndicator size="small" color={DEEP_BLUE} style={{ marginVertical: 20 }} />
            ) : cloudFiles.length === 0 ? (
              <Text style={styles.noFilesText}>No files in your cloud drive.</Text>
            ) : (
              <ScrollView style={{ maxHeight: 300 }}>
                {cloudFiles.map(file => (
                  <TouchableOpacity key={file.id} style={styles.cloudFileItem} onPress={() => handleSelectCloudFile(file)}>
                    <Ionicons name="document-text-outline" size={20} color="#64748B" />
                    <Text style={styles.cloudFileName} numberOfLines={1}>{file.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const markdownStyles = StyleSheet.create({
  body: {
    color: '#1E293B',
    fontSize: 15,
    lineHeight: 24,
  },
  strong: {
    fontWeight: '700',
    color: '#0F172A',
  },
  heading1: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 12,
    marginBottom: 6,
  },
  heading2: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 12,
    marginBottom: 6,
  },
  heading3: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
    marginBottom: 4,
  },
  paragraph: {
    marginTop: 4,
    marginBottom: 4,
  },
  list_item: {
    marginTop: 2,
    marginBottom: 2,
  },
  bullet_list: {
    marginTop: 4,
    marginBottom: 4,
  }
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iconBtn: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
  },
  keyboardView: {
    flex: 1,
  },
  chatContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  chatList: {
    padding: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  messageWrapper: {
    flexDirection: 'row',
    marginBottom: 24,
    alignItems: 'flex-start',
  },
  messageWrapperUser: {
    justifyContent: 'flex-end',
  },
  messageWrapperAssistant: {
    justifyContent: 'flex-start',
  },
  assistantAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: DEEP_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 4,
  },
  messageBubble: {
    maxWidth: '85%',
  },
  messageBubbleUser: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 20,
    borderBottomRightRadius: 4,
  },
  messageBubbleAssistant: {
    backgroundColor: 'transparent',
    paddingTop: 4,
  },
  messageTextUser: {
    color: '#1E293B',
    fontSize: 16,
    lineHeight: 24,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    padding: 6,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
  },
  actionBtnText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
    marginLeft: 6,
  },
  errorWrapper: {
    alignSelf: 'center',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
    marginBottom: 8,
    textAlign: 'center',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  retryText: {
    color: '#EF4444',
    fontWeight: '600',
    marginLeft: 4,
    fontSize: 13,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
    padding: 20,
  },
  emptyAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 300,
    marginBottom: 32,
  },
  suggestionsContainer: {
    width: '100%',
    maxWidth: 600,
    gap: 12,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  suggestionText: {
    fontSize: 15,
    color: '#334155',
    fontWeight: '500',
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingLeft: 24,
  },
  typingText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#64748B',
  },
  inputWrapper: {
    padding: 16,
    paddingTop: 8,
    backgroundColor: '#FFFFFF',
  },
  inputPill: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 6,
    minHeight: 52,
  },
  attachBtn: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
    height: 38,
  },
  textInput: {
    flex: 1,
    paddingHorizontal: 8,
    paddingTop: Platform.OS === 'web' ? 10 : 8,
    paddingBottom: Platform.OS === 'web' ? 10 : 8,
    minHeight: 38,
    maxHeight: 120,
    fontSize: 16,
    color: '#1E293B',
    ...(Platform.OS === 'web' && { outlineStyle: 'none' } as any),
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
    marginRight: 2,
  },
  sendBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  disclaimer: {
    textAlign: 'center',
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  pickerModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    maxHeight: '80%',
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 20,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  pickerOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginLeft: 12,
  },
  pickerDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  pickerSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 12,
  },
  noFilesText: {
    color: '#94A3B8',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 10,
  },
  cloudFileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  cloudFileName: {
    fontSize: 15,
    color: '#334155',
    marginLeft: 12,
    flex: 1,
  }
});
