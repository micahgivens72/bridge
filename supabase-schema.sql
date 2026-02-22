-- ═══════════════════════════════════════════════
-- Bridge: Database Schema
-- Run this in the Supabase SQL editor
-- ═══════════════════════════════════════════════

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- ═══════════════════════════════════════════════
-- BRIDGES: Core entity — one per context-transfer session
-- ═══════════════════════════════════════════════
create table bridges (
  id uuid primary key default uuid_generate_v4(),
  sender_id uuid references auth.users(id) on delete cascade not null,

  -- Status
  status text not null default 'analyzing' check (status in (
    'analyzing',        -- AI is processing the document
    'questions_ready',  -- Questions generated, ready to send
    'sent',             -- Email sent to expert
    'in_progress',      -- Expert is responding
    'completed',        -- Expert finished, package ready
    'delivered'         -- Sender has viewed the package
  )),

  -- Document
  document_text text,
  document_file_url text,
  document_type text check (document_type in ('paste', 'pdf', 'docx', 'freeform')),
  document_sentences jsonb,       -- [{index, text, start, end}]
  highlighted_ranges jsonb,       -- [{sentenceIndex, text}]

  -- Freeform mode
  freeform_text text,

  -- AI analysis output
  confusion_analysis jsonb,       -- AI output: why each highlight is confusing

  -- Expert info
  expert_email text,
  expert_token text unique,       -- Crypto random token for unauthenticated access
  expert_name text,

  -- Urgency
  urgency_level text check (urgency_level in ('now', 'today', 'tomorrow', 'none')),
  urgency_deadline timestamptz,   -- Calculated from urgency_level at send time

  -- AI-generated content
  stakes_summary text,
  expert_reason text,             -- Why they're the right person

  -- Synthesis
  synthesized_package jsonb,      -- Final AI-synthesized output
  flags jsonb,                    -- [{type, text}]

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ═══════════════════════════════════════════════
-- SECTIONS: Grouped questions within a bridge
-- ═══════════════════════════════════════════════
create table sections (
  id uuid primary key default uuid_generate_v4(),
  bridge_id uuid references bridges(id) on delete cascade not null,
  order_index integer not null,
  title text,

  created_at timestamptz default now()
);

-- ═══════════════════════════════════════════════
-- QUESTIONS: Individual questions with pre-drafts and responses
-- ═══════════════════════════════════════════════
create table questions (
  id uuid primary key default uuid_generate_v4(),
  section_id uuid references sections(id) on delete cascade not null,
  bridge_id uuid references bridges(id) on delete cascade not null,
  order_index integer not null,

  -- Question
  question_text text not null,
  highlighted_sentence_indices jsonb,  -- Which sentences this question relates to

  -- AI pre-draft
  predraft_text text,
  predraft_confidence real,            -- 0.0 to 1.0

  -- Expert response
  response_type text check (response_type in ('confirmed', 'typed', 'audio')),
  response_text text,
  audio_file_url text,

  -- AI analysis of response
  contradictions jsonb,                -- [{doc_excerpt, expert_says, explanation}]

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ═══════════════════════════════════════════════
-- CHAT MESSAGES: Sender follow-up chat
-- ═══════════════════════════════════════════════
create table chat_messages (
  id uuid primary key default uuid_generate_v4(),
  bridge_id uuid references bridges(id) on delete cascade not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,

  created_at timestamptz default now()
);

-- ═══════════════════════════════════════════════
-- INDEXES
-- ═══════════════════════════════════════════════
create index idx_bridges_sender on bridges(sender_id);
create index idx_bridges_token on bridges(expert_token);
create index idx_bridges_status on bridges(status);
create index idx_sections_bridge on sections(bridge_id);
create index idx_questions_section on questions(section_id);
create index idx_questions_bridge on questions(bridge_id);
create index idx_chat_messages_bridge on chat_messages(bridge_id);

-- ═══════════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════════
alter table bridges enable row level security;
alter table sections enable row level security;
alter table questions enable row level security;
alter table chat_messages enable row level security;

-- Senders can read/write their own bridges
create policy "Senders can view own bridges"
  on bridges for select
  using (auth.uid() = sender_id);

create policy "Senders can create bridges"
  on bridges for insert
  with check (auth.uid() = sender_id);

create policy "Senders can update own bridges"
  on bridges for update
  using (auth.uid() = sender_id);

-- Sections: viewable by bridge sender
create policy "Senders can view sections of own bridges"
  on sections for select
  using (bridge_id in (select id from bridges where sender_id = auth.uid()));

-- Questions: viewable by bridge sender
create policy "Senders can view questions of own bridges"
  on questions for select
  using (bridge_id in (select id from bridges where sender_id = auth.uid()));

-- Chat messages: sender can read/write their own bridge's messages
create policy "Senders can view chat messages"
  on chat_messages for select
  using (bridge_id in (select id from bridges where sender_id = auth.uid()));

create policy "Senders can create chat messages"
  on chat_messages for insert
  with check (bridge_id in (select id from bridges where sender_id = auth.uid()));

-- ═══════════════════════════════════════════════
-- STORAGE BUCKETS
-- ═══════════════════════════════════════════════
-- Run these separately in Supabase:
-- 1. Create a 'documents' bucket (public: false)
-- 2. Create an 'audio' bucket (public: false)

-- ═══════════════════════════════════════════════
-- UPDATED_AT TRIGGER
-- ═══════════════════════════════════════════════
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger bridges_updated_at
  before update on bridges
  for each row execute function update_updated_at();

create trigger questions_updated_at
  before update on questions
  for each row execute function update_updated_at();

-- ═══════════════════════════════════════════════
-- ENABLE REALTIME
-- ═══════════════════════════════════════════════
alter publication supabase_realtime add table bridges;
alter publication supabase_realtime add table questions;
