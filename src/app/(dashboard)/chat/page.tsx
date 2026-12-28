import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DeptChatBox } from '@/components/DeptChatBox'

export default async function ChatPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) redirect('/login')

  const { data: channels } = await supabase
    .from('chat_channels')
    .select('id, name')
    .order('name')

  return <DeptChatBox channels={channels ?? []} userEmail={user.email} />
}