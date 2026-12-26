import { supabase } from './supabase';

// Shared CMS AI assistant caller. Works as soon as the server has a
// GEMINI_API_KEY; the owner never picks a model. Result is returned for
// preview in the form before saving.
export async function runAdminAi(body: Record<string, unknown>): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const bearer = data.session?.access_token || '';
  const response = await fetch('/api/ai/admin', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${bearer}` },
    body: JSON.stringify(body),
  });
  let payload: any = {};
  try {
    payload = await response.json();
  } catch {
    // ignore non-JSON
  }
  if (!response.ok) throw new Error(payload.error || 'فشل طلب الذكاء الاصطناعي');
  return String(payload.result || '');
}

export async function imageUrlToAiPayload(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('تعذر قراءة الصورة');
  const blob = await response.blob();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type)) {
    throw new Error('صيغة الصورة غير مدعومة للتحليل');
  }
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  return { mimeType: blob.type, data };
}
