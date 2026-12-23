// Web3Forms emails the form to the site owner. Its access key is meant to be public.
const WEB3FORMS_ACCESS_KEY = '911be565-17b5-42f1-992f-5bc79aab7aca';

/** Sends a form to the site owner. Returns what went wrong, or null once it's sent. */
export async function sendForm(formData: FormData): Promise<string | null> {
  formData.append('access_key', WEB3FORMS_ACCESS_KEY);

  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    return data.success ? null : data.message || 'Could not send. Please try again.';
  } catch {
    return 'Network error while sending. Please check your connection and try again.';
  }
}
