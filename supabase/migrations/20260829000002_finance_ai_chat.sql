-- Create finance_ai_chats table
CREATE TABLE finance_ai_chats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'New Conversation',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create finance_ai_messages table
CREATE TABLE finance_ai_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chat_id UUID REFERENCES finance_ai_chats(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for finance_ai_chats
ALTER TABLE finance_ai_chats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own AI chats"
    ON finance_ai_chats
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- RLS for finance_ai_messages
ALTER TABLE finance_ai_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage messages in their AI chats"
    ON finance_ai_messages
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM finance_ai_chats
            WHERE finance_ai_chats.id = finance_ai_messages.chat_id
            AND finance_ai_chats.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM finance_ai_chats
            WHERE finance_ai_chats.id = finance_ai_messages.chat_id
            AND finance_ai_chats.user_id = auth.uid()
        )
    );
