import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Animated,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Skeleton from '../../../../components/ui/Skeleton';

const DEEP_BLUE = '#003366';
const GOLD = '#FFD700';



type MessageDetail = {
  id: string;
  sender_id: string;
  receiver_id: string;
  file_url: string | null;
  file_name: string | null;
  file_type: string | null;
  subject: string | null;
  message: string | null;
  reply_to_id: string | null;
  status: string;
  created_at: string;
  sender_profile: { full_name: string | null; custom_id: string | null; role?: string | null } | null;
  receiver_profile: { full_name: string | null; custom_id: string | null; role?: string | null } | null;
  reply_to?: {
    id: string;
    subject: string | null;
    message: string | null;
    created_at: string;
    sender_profile: { full_name: string | null } | null;
  } | null;
  sender_visibility?: string;
  receiver_visibility?: string;
};

function getInitials(name: string | null | undefined): string {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }) + ' at ' + date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MessageDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [message, setMessage] = useState<MessageDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    loadMessage();
  }, [id]);

  const loadMessage = async () => {
    if (!id || id === 'undefined') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      setCurrentUserId(session?.user?.id ?? null);

      // Main message fetch (no self-join)
      const { data, error } = await supabase
        .from('shared_files')
        .select(`
          *,
          sender_profile:profiles!sender_id ( full_name, custom_id, role ),
          receiver_profile:profiles!receiver_id ( full_name, custom_id, role )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;

      // If this is a reply, fetch the original message separately
      let messageWithReply: any = data;
      if (data.reply_to_id) {
        const { data: parentData } = await supabase
          .from('shared_files')
          .select(`
            id,
            subject,
            message,
            created_at,
            sender_profile:profiles!sender_id ( full_name )
          `)
          .eq('id', data.reply_to_id)
          .single();
        messageWithReply = { ...data, reply_to: parentData ?? null };
      }

      setMessage(messageWithReply);

      // Mark as read if this user is the receiver and it's unread
      if (data.receiver_id === session?.user?.id && data.status === 'unread') {
        await supabase
          .from('shared_files')
          .update({ status: 'read' })
          .eq('id', id);
      }
    } catch (e: any) {
      Alert.alert('Error', 'Could not load this message.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAttachment = async () => {
    if (!message?.file_url) return;
    try {
      await Linking.openURL(message.file_url);
    } catch (e) {
      Alert.alert('Error', 'Could not open the attachment.');
    }
  };

  const handleReply = () => {
    if (!message) return;
    // Navigate to compose, pre-selecting the original sender as recipient
    const recipientId = message.sender_id === currentUserId
      ? message.receiver_id
      : message.sender_id;
    
    router.push({
      pathname: '/(tabs)/(shared)/inbox/compose',
      params: {
        recipientId: recipientId,
        replyToId: message.id,
        replySubject: message.subject || ''
      }
    } as any);
  };

  const handleUnsend = async () => {
    Alert.alert(
      "Unsend Message",
      "This will recall the message, turning it into a draft and removing it from the recipient's inbox.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Unsend", 
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            await supabase.from('shared_files').update({ status: 'draft' }).eq('id', id);
            router.push('/(tabs)/(shared)/inbox' as any);
          }
        }
      ]
    );
  };

  const handleTrash = async () => {
    Alert.alert(
      "Move to Trash",
      "Are you sure you want to move this message to the trash?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Trash", 
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            if (currentUserId === message?.sender_id) {
              await supabase.from('shared_files').update({ sender_visibility: 'trash' }).eq('id', id);
            } else {
              await supabase.from('shared_files').update({ receiver_visibility: 'trash' }).eq('id', id);
            }
            router.push('/(tabs)/(shared)/inbox' as any);
          }
        }
      ]
    );
  };

  const handleRestore = async () => {
    setLoading(true);
    if (currentUserId === message?.sender_id) {
      await supabase.from('shared_files').update({ sender_visibility: 'active' }).eq('id', id);
    } else {
      await supabase.from('shared_files').update({ receiver_visibility: 'active' }).eq('id', id);
    }
    router.push('/(tabs)/(shared)/inbox' as any);
  };

  const handleDeletePermanently = async () => {
    Alert.alert(
      "Delete Permanently",
      "This action cannot be undone. Are you sure?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            if (currentUserId === message?.sender_id) {
              await supabase.from('shared_files').update({ sender_visibility: 'deleted' }).eq('id', id);
            } else {
              await supabase.from('shared_files').update({ receiver_visibility: 'deleted' }).eq('id', id);
            }
            router.push('/(tabs)/(shared)/inbox' as any);
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[DEEP_BLUE, '#00509E']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}
        >
          <Skeleton width={22} height={22} borderRadius={11} />
          <Skeleton width={150} height={20} style={{ marginHorizontal: 16 }} />
          <View style={{ width: 60 }} />
        </LinearGradient>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentPadding}>
          {/* Sender profile skeleton */}
          <View style={styles.profileRow}>
            <Skeleton width={48} height={48} borderRadius={24} style={{ marginRight: 12 }} />
            <View style={{ flex: 1, gap: 8 }}>
              <Skeleton width="60%" height={20} />
              <Skeleton width="40%" height={16} />
            </View>
          </View>

          {/* Meta skeleton */}
          <View style={[styles.metaRow, { gap: 12 }]}>
            <Skeleton width="30%" height={16} />
            <Skeleton width="40%" height={16} />
          </View>

          {/* Subject and body skeleton */}
          <Skeleton width="80%" height={28} style={{ marginBottom: 16 }} />
          <View style={styles.divider} />
          
          <View style={styles.bodyContainer}>
            <Skeleton width="100%" height={16} style={{ marginBottom: 12 }} />
            <Skeleton width="100%" height={16} style={{ marginBottom: 12 }} />
            <Skeleton width="90%" height={16} style={{ marginBottom: 12 }} />
            <Skeleton width="60%" height={16} />
          </View>
        </ScrollView>
      </View>
    );
  }

  if (!message) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="mail-unread-outline" size={64} color="#CBD5E1" />
        <Text style={styles.notFoundText}>Message not found.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.push('/(tabs)/(shared)/inbox' as any)}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isCurrentUserSender = message.sender_id === currentUserId;
  const senderName = message.sender_profile?.full_name ?? 'Unknown Sender';
  const receiverName = message.receiver_profile?.full_name ?? 'Unknown Recipient';
  const senderRole = message.sender_profile?.role ?? 'Administrator';
  const senderCustomId = message.sender_profile?.custom_id;
  const isTrashed = isCurrentUserSender ? message.sender_visibility === 'trash' : message.receiver_visibility === 'trash';

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[DEEP_BLUE, '#00509E']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity style={styles.backButton} onPress={() => router.push('/(tabs)/(shared)/inbox' as any)}>
          <Ionicons name="arrow-back" size={22} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {isCurrentUserSender ? `To: ${receiverName}` : `From: ${senderName}`}
        </Text>
        {message.status === 'draft' ? (
          <View style={styles.draftBadge}>
            <Text style={styles.draftBadgeText}>Draft</Text>
          </View>
        ) : isTrashed ? (
          <View style={[styles.draftBadge, { backgroundColor: '#EF4444' }]}>
            <Text style={styles.draftBadgeText}>Trashed</Text>
          </View>
        ) : (
          <TouchableOpacity onPress={handleTrash} style={{ padding: 8 }}>
            <Ionicons name="trash-outline" size={20} color="#FFF" />
          </TouchableOpacity>
        )}
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Sender Info Card */}
        <View style={styles.senderCard}>
          <View style={styles.avatarWrapper}>
            <LinearGradient
              colors={[DEEP_BLUE, '#0077CC']}
              style={styles.avatarCircle}
            >
              <Text style={styles.avatarText}>{getInitials(senderName)}</Text>
            </LinearGradient>
          </View>
          <View style={styles.senderMeta}>
            <Text style={styles.senderName}>{senderName}</Text>
            <Text style={styles.senderRole}>{senderRole}</Text>
            {senderCustomId ? (
              <Text style={styles.senderCustomId}>ID: {senderCustomId}</Text>
            ) : null}
          </View>
        </View>

        {/* Date / To row */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={14} color="#94A3B8" />
            <Text style={styles.metaText}>{formatDateTime(message.created_at)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="person-outline" size={14} color="#94A3B8" />
            <Text style={styles.metaText}>To: {receiverName}</Text>
          </View>
        </View>

        {/* Quoted original message (if this is a reply) */}
        {message.reply_to && (
          <TouchableOpacity
            style={styles.quotedCard}
            onPress={() => router.push(`/(tabs)/(shared)/inbox/${message.reply_to!.id}` as any)}
            activeOpacity={0.75}
          >
            <View style={styles.quotedBar} />
            <View style={styles.quotedContent}>
              <View style={styles.quotedHeader}>
                <Ionicons name="return-up-back" size={13} color="#64748B" />
                <Text style={styles.quotedFrom}>
                  {message.reply_to.sender_profile?.full_name ?? 'Unknown'}
                </Text>
                {message.reply_to.subject ? (
                  <Text style={styles.quotedSubject} numberOfLines={1}>
                    · {message.reply_to.subject}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.quotedBody} numberOfLines={2}>
                {message.reply_to.message || '(No message body)'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={14} color="#CBD5E1" />
          </TouchableOpacity>
        )}

        {/* Subject */}
        {message.subject ? (
          <Text style={styles.subjectTitle}>{message.subject}</Text>
        ) : (
          <Text style={styles.noSubjectTitle}>(No Subject)</Text>
        )}

        <View style={styles.divider} />

        {/* Message Body */}
        <View style={styles.bodyContainer}>
          {message.message ? (
            <Text style={styles.bodyText}>{message.message}</Text>
          ) : (
            <Text style={styles.noBodyText}>(No message body)</Text>
          )}
        </View>

        {/* Attachment */}
        {message.file_url && message.file_name && (
          <TouchableOpacity
            style={styles.attachmentCard}
            onPress={handleOpenAttachment}
          >
            <LinearGradient
              colors={['#F0F4FF', '#E8EFFF']}
              style={styles.attachmentIconWrapper}
            >
              <Ionicons name="document-text" size={28} color={DEEP_BLUE} />
            </LinearGradient>
            <View style={styles.attachmentMeta}>
              <Text style={styles.attachmentName} numberOfLines={1}>
                {message.file_name}
              </Text>
              <Text style={styles.attachmentAction}>Tap to open</Text>
            </View>
            <Ionicons name="open-outline" size={20} color={DEEP_BLUE} />
          </TouchableOpacity>
        )}

        {/* Action Buttons */}
        {isTrashed ? (
          <View style={styles.actions}>
            <TouchableOpacity style={styles.restoreButton} onPress={handleRestore}>
              <Ionicons name="refresh-outline" size={20} color="#10B981" />
              <Text style={styles.restoreButtonText}>Restore</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deletePermanentlyButton} onPress={handleDeletePermanently}>
              <Ionicons name="trash-bin" size={20} color="#EF4444" />
              <Text style={styles.deletePermanentlyButtonText}>Delete Permanently</Text>
            </TouchableOpacity>
          </View>
        ) : message.status !== 'draft' ? (
          <View style={styles.actions}>
            <TouchableOpacity style={styles.replyButton} onPress={handleReply}>
              <Ionicons name="return-up-back-outline" size={20} color={DEEP_BLUE} />
              <Text style={styles.replyButtonText}>Reply</Text>
            </TouchableOpacity>
            {isCurrentUserSender && (
              <TouchableOpacity style={styles.unsendButton} onPress={handleUnsend}>
                <Ionicons name="arrow-undo-outline" size={20} color="#EF4444" />
                <Text style={styles.unsendButtonText}>Unsend</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}

        {message.status === 'draft' && (
          <TouchableOpacity
            style={styles.editDraftButton}
            onPress={() => router.push(`/(tabs)/(shared)/inbox/compose?draftId=${message.id}` as any)}
          >
            <Ionicons name="pencil-outline" size={18} color="#FFF" />
            <Text style={styles.editDraftText}>Edit Draft</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F7FA',
    gap: 16,
  },
  notFoundText: {
    fontSize: 18,
    color: '#94A3B8',
    fontWeight: '500',
  },
  backBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: DEEP_BLUE,
    borderRadius: 20,
  },
  backBtnText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  contentPadding: {
    padding: 20,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
    color: '#FFF',
  },
  draftBadge: {
    backgroundColor: GOLD,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  draftBadgeText: {
    color: DEEP_BLUE,
    fontSize: 12,
    fontWeight: 'bold',
  },

  scrollView: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 48 },

  // Sender Card
  senderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
    gap: 16,
  },
  avatarWrapper: {},
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: 'bold',
  },
  senderMeta: { flex: 1 },
  senderName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  senderRole: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    marginBottom: 2,
  },
  senderCustomId: {
    fontSize: 12,
    color: '#94A3B8',
  },

  // Meta row
  metaRow: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: '#64748B',
    flex: 1,
  },

  subjectTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 12,
    lineHeight: 30,
  },
  noSubjectTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#94A3B8',
    fontStyle: 'italic',
    marginBottom: 12,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginBottom: 16,
  },

  // Message body
  bodyContainer: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
    minHeight: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  bodyText: {
    fontSize: 16,
    color: '#334155',
    lineHeight: 26,
  },
  noBodyText: {
    fontSize: 15,
    color: '#94A3B8',
    fontStyle: 'italic',
  },

  // Attachment card
  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    shadowColor: DEEP_BLUE,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    gap: 12,
  },
  attachmentIconWrapper: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  attachmentMeta: { flex: 1 },
  attachmentName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  attachmentAction: {
    fontSize: 12,
    color: DEEP_BLUE,
    fontWeight: '500',
  },

  // Action buttons
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  replyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: DEEP_BLUE,
    borderRadius: 14,
    paddingVertical: 14,
  },
  replyButtonText: {
    color: DEEP_BLUE,
    fontSize: 16,
    fontWeight: '700',
  },
  restoreButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderRadius: 14,
    paddingVertical: 14,
  },
  restoreButtonText: {
    color: '#10B981',
    fontSize: 15,
    fontWeight: '700',
  },
  deletePermanentlyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    paddingVertical: 14,
  },
  deletePermanentlyButtonText: {
    color: '#EF4444',
    fontSize: 15,
    fontWeight: '700',
  },
  unsendButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    paddingVertical: 14,
  },
  unsendButtonText: {
    color: '#EF4444',
    fontSize: 15,
    fontWeight: '700',
  },

  editDraftButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: DEEP_BLUE,
    borderRadius: 14,
    paddingVertical: 16,
  },
  editDraftText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },

  // Quoted original message card
  quotedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
    overflow: 'hidden',
  },
  quotedBar: {
    width: 3,
    borderRadius: 2,
    backgroundColor: '#94A3B8',
    alignSelf: 'stretch',
    minHeight: 36,
  },
  quotedContent: {
    flex: 1,
    gap: 4,
  },
  quotedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  quotedFrom: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  quotedSubject: {
    fontSize: 12,
    color: '#94A3B8',
    flex: 1,
    fontWeight: '500',
  },
  quotedBody: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 18,
    fontStyle: 'italic',
  },
});
