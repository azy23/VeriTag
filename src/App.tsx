import { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';
import { getDeviceKey } from './deviceKey';
import {
  ShieldCheck,
  ShieldAlert,
  XCircle,
  PhoneCall,
  Search,
  Building2,
  Ban,
  Flag,
  Send,
  CheckCircle2,
  KeyRound,
  Lock,
} from 'lucide-react';

interface VerifyResult {
  status:
    | 'authentic'
    | 'authentic_repeat'
    | 'warning'
    | 'revoked'
    | 'invalid'
    | 'pin_required'
    | 'wrong_pin'
    | 'locked';
  code?: string;
  product_name?: string;
  batch_number?: string;
  company_name?: string;
  hotline?: string;
  logo_url?: string;
  brand_color?: string;
  scan_count?: number;
  first_scanned_at?: string;
  remaining_attempts?: number;
  locked_until?: string;
  revoke_reason?: string;
}

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const codeParam = params.get('code');

  if (codeParam) {
    return <VerifyView code={codeParam.trim().toUpperCase()} />;
  }

  return <HomeView />;
}

function HomeView() {
  const [manualCode, setManualCode] = useState('');

  const handleManualCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    window.location.href = `/?code=${encodeURIComponent(manualCode.trim().toUpperCase())}`;
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'sans-serif' }}>
      <div style={{ backgroundColor: '#fff', padding: '32px 24px', borderRadius: '20px', boxShadow: '0 10px 30px rgba(0,0,0,0.06)', width: '100%', maxWidth: '420px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', padding: '14px', backgroundColor: '#eff6ff', borderRadius: '16px', color: '#2563eb', marginBottom: '16px' }}>
          <ShieldCheck size={36} />
        </div>
        <h2 style={{ margin: '0 0 8px', color: '#0f172a' }}>VeriTag စစ်ဆေးရေးစနစ်</h2>
        <p style={{ color: '#64748b', fontSize: '14px', lineHeight: '1.6', margin: '0 0 24px' }}>
          ပုလင်းပေါ်ရှိ QR Code ကို ဖုန်းကင်မရာဖြင့် စကင်န်ဖတ်ပါ (သို့မဟုတ်) ကုဒ်နံပါတ်ကို အောက်တွင် ရိုက်ထည့်စစ်ဆေးပါ။
        </p>

        <form onSubmit={handleManualCheck}>
          <input
            type="text"
            placeholder="ဥပမာ - VT-8X9K2M4P"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            style={{ width: '100%', padding: '14px', fontSize: '16px', borderRadius: '12px', border: '1px solid #cbd5e1', boxSizing: 'border-box', marginBottom: '12px', textAlign: 'center', fontWeight: 600 }}
          />
          <button
            type="submit"
            style={{ width: '100%', padding: '14px', fontSize: '16px', fontWeight: 600, backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            <Search size={18} /> စစ်ဆေးမည်
          </button>
        </form>
      </div>
    </div>
  );
}

function VerifyView({ code }: { code: string }) {
  const [data, setData] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [verifyingPin, setVerifyingPin] = useState(false);
  const hasChecked = useRef(false);

  useEffect(() => {
    if (hasChecked.current) return;
    hasChecked.current = true;

    const verify = async () => {
      const { data: rpcData, error } = await supabase.rpc('verify_bottle_code', {
        p_code: code,
        p_device_key: getDeviceKey(),
      });
      if (error || !rpcData) {
        setData({ status: 'invalid' });
      } else {
        setData(rpcData as VerifyResult);
      }
      setLoading(false);
    };

    verify();
  }, [code]);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim().length !== 4) {
      setPinError('ခဲခြစ်အောက်မှ ဂဏန်း ၄ လုံးကို ပြည့်စုံအောင် ရိုက်ထည့်ပါ။');
      return;
    }

    setVerifyingPin(true);
    setPinError('');

    const { data: rpcData, error } = await supabase.rpc('verify_bottle_code', {
      p_code: code,
      p_pin: pinInput.trim(),
      p_device_key: getDeviceKey(),
    });

    setVerifyingPin(false);

    if (error || !rpcData) {
      setPinError('စစ်ဆေးရာတွင် အမှားဖြစ်နေပါသည်။ ပြန်လည်ကြိုးစားပါ။');
      return;
    }

    const result = rpcData as VerifyResult;
    if (result.status === 'wrong_pin') {
      const remainText =
        typeof result.remaining_attempts === 'number'
          ? ` (ကျန်ရှိကြိမ်ရေ ${result.remaining_attempts} ကြိမ်)`
          : '';
      setPinError(`PIN နံပါတ် မှားယွင်းနေပါသည်။ ခဲခြစ်အောက်မှ ဂဏန်း ၄ လုံးကို ပြန်လည်စစ်ဆေးပါ${remainText}။`);
    } else {
      setData(result);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif', backgroundColor: '#f8fafc' }}>
        <div style={{ textAlign: 'center', color: '#475569' }}>
          <h3>စစ်ဆေးနေပါသည်...</h3>
        </div>
      </div>
    );
  }

  const brandColor = data?.brand_color || '#2563eb';

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'sans-serif' }}>
      <div style={{ width: '100%', maxWidth: '440px' }}>
        {/* ၀။ 4-Digit Scratch PIN တောင်းသည့် စာမျက်နှာ (Branded) */}
        {(data?.status === 'pin_required' || data?.status === 'wrong_pin') && (
          <div style={{ backgroundColor: '#fff', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)', border: `2px solid ${brandColor}` }}>
            <div style={{ backgroundColor: brandColor, color: '#fff', padding: '24px 20px', textAlign: 'center' }}>
              {data.logo_url ? (
                <div style={{ display: 'inline-block', backgroundColor: '#fff', padding: '8px 12px', borderRadius: '12px', marginBottom: '12px' }}>
                  <img src={data.logo_url} alt={data.company_name} style={{ height: '48px', maxWidth: '160px', objectFit: 'contain', display: 'block' }} />
                </div>
              ) : (
                <KeyRound size={48} style={{ marginBottom: '8px' }} />
              )}
              <h2 style={{ margin: '0 0 6px', fontSize: '20px' }}>နှစ်ထပ်လုံခြုံရေး စစ်ဆေးရန်</h2>
              <p style={{ margin: 0, fontSize: '13px', opacity: 0.95 }}>
                ပုလင်းပေါ်ရှိ ခဲခြစ်ကို ခြစ်ပြီး <strong>ဂဏန်း ၄ လုံး PIN</strong> ကို ရိုက်ထည့်ပါ။
              </p>
            </div>
            <div style={{ padding: '24px' }}>
              <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '10px', fontSize: '13px', color: '#475569' }}>
                <div><strong>ကုမ္ပဏီ:</strong> {data.company_name}</div>
                <div><strong>ကုန်ပစ္စည်း:</strong> {data.product_name}</div>
                <div><strong>Code:</strong> <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{data.code}</span></div>
              </div>

              <form onSubmit={handlePinSubmit}>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="• • • •"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  style={{
                    width: '100%',
                    padding: '14px',
                    fontSize: '26px',
                    letterSpacing: '12px',
                    textAlign: 'center',
                    fontWeight: 700,
                    fontFamily: 'monospace',
                    borderRadius: '12px',
                    border: pinError ? '2px solid #dc2626' : '2px solid #cbd5e1',
                    boxSizing: 'border-box',
                    marginBottom: '12px',
                  }}
                />

                {pinError && (
                  <div style={{ color: '#dc2626', fontSize: '13px', marginBottom: '12px', backgroundColor: '#fef2f2', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    {pinError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={verifyingPin}
                  style={{ width: '100%', padding: '14px', backgroundColor: brandColor, color: '#fff', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: 600, cursor: 'pointer' }}
                >
                  {verifyingPin ? 'စစ်ဆေးနေပါသည်...' : 'PIN အတည်ပြုမည်'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ၁။ အစိမ်းရောင် - အစစ်အမှန် (ပထမဆုံးအကြိမ်) */}
        {data?.status === 'authentic' && (
          <div style={{ backgroundColor: '#fff', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)', border: '2px solid #16a34a' }}>
            <div style={{ backgroundColor: '#16a34a', color: '#fff', padding: '28px 20px', textAlign: 'center' }}>
              <ShieldCheck size={56} style={{ marginBottom: '8px' }} />
              <h1 style={{ margin: '0 0 6px', fontSize: '24px' }}>အစစ်အမှန် ဖြစ်ပါသည်</h1>
              <p style={{ margin: 0, fontSize: '14px', opacity: 0.95 }}>ပထမဆုံးအကြိမ် စစ်ဆေးအတည်ပြုပြီးပါပြီ။</p>
            </div>
            <div style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', backgroundColor: '#f0fdf4', borderRadius: '10px', color: '#15803d', fontWeight: 700, marginBottom: '16px' }}>
                {data.logo_url ? (
                  <img src={data.logo_url} alt={data.company_name} style={{ height: '32px', maxWidth: '80px', objectFit: 'contain', backgroundColor: '#fff', padding: '2px', borderRadius: '6px' }} />
                ) : (
                  <Building2 size={18} />
                )}
                <span>{data.company_name}</span>
              </div>
              <InfoRow label="ကုန်ပစ္စည်း" value={data.product_name} />
              <InfoRow label="Batch နံပါတ်" value={data.batch_number} />
              <InfoRow label="Unique Code" value={data.code} mono />
              <InfoRow label="စစ်ဆေးချိန်" value={data.first_scanned_at ? new Date(data.first_scanned_at).toLocaleString() : '-'} />
            </div>
          </div>
        )}

        {/* ၁-ခ။ အပြာ/စိမ်းနုရောင် - ဖုန်းတစ်လုံးတည်းမှ ထပ်မံစစ်ဆေးခြင်း (Same Device) */}
        {data?.status === 'authentic_repeat' && (
          <div style={{ backgroundColor: '#fff', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)', border: '2px solid #0284c7' }}>
            <div style={{ backgroundColor: '#0284c7', color: '#fff', padding: '28px 20px', textAlign: 'center' }}>
              <ShieldCheck size={56} style={{ marginBottom: '8px' }} />
              <h1 style={{ margin: '0 0 6px', fontSize: '22px' }}>စစ်ဆေးပြီးသား အစစ်အမှန်</h1>
              <p style={{ margin: 0, fontSize: '14px', opacity: 0.95 }}>
                ဤပုလင်းကို သင်၏ ဤဖုန်းဖြင့် အစစ်အမှန်အဖြစ် စစ်ဆေးအတည်ပြုပြီးသား ဖြစ်ပါသည်။
              </p>
            </div>
            <div style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', backgroundColor: '#f0f9ff', borderRadius: '10px', color: '#0369a1', fontWeight: 700, marginBottom: '16px' }}>
                {data.logo_url ? (
                  <img src={data.logo_url} alt={data.company_name} style={{ height: '32px', maxWidth: '80px', objectFit: 'contain', backgroundColor: '#fff', padding: '2px', borderRadius: '6px' }} />
                ) : (
                  <Building2 size={18} />
                )}
                <span>{data.company_name}</span>
              </div>
              <InfoRow label="ကုန်ပစ္စည်း" value={data.product_name} />
              <InfoRow label="Batch နံပါတ်" value={data.batch_number} />
              <InfoRow label="Unique Code" value={data.code} mono />
              <InfoRow label="ပထမဆုံး စစ်ခဲ့ချိန်" value={data.first_scanned_at ? new Date(data.first_scanned_at).toLocaleString() : '-'} />
            </div>
          </div>
        )}

        {/* ၂။ အနီရောင် - အခြားဖုန်းမှ အသုံးပြုပြီးသား သတိပေးချက် */}
        {data?.status === 'warning' && (
          <div style={{ backgroundColor: '#fff', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)', border: '2px solid #dc2626' }}>
            <div style={{ backgroundColor: '#dc2626', color: '#fff', padding: '28px 20px', textAlign: 'center' }}>
              <ShieldAlert size={56} style={{ marginBottom: '8px' }} />
              <h1 style={{ margin: '0 0 6px', fontSize: '24px' }}>သတိပြုရန်!</h1>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.5' }}>
                ဤကုဒ်ကို အခြားဖုန်းဖြင့် အသုံးပြုပြီးသား ဖြစ်နေပါသည်။ အခုမှ ခဲခြစ်ခြစ်ပြီး စစ်တာဆိုရင် <strong>အတု (သို့) ပြန်ဖြည့်ပုလင်း</strong> ဖြစ်နိုင်ပါသည်။
              </p>
            </div>
            <div style={{ padding: '24px' }}>
              <InfoRow label="စစ်ဆေးပြီး အကြိမ်ရေ" value={`${data.scan_count} ကြိမ်`} highlight />
              <InfoRow label="ပထမဆုံး စစ်ခဲ့ချိန်" value={data.first_scanned_at ? new Date(data.first_scanned_at).toLocaleString() : '-'} />
              <InfoRow label="ကုမ္ပဏီ" value={data.company_name} />
              <InfoRow label="ကုန်ပစ္စည်း" value={data.product_name} />
              <InfoRow label="Unique Code" value={data.code} mono />

              {data.hotline && (
                <a
                  href={`tel:${data.hotline}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '20px', padding: '14px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '12px', textDecoration: 'none', fontWeight: 700 }}
                >
                  <PhoneCall size={18} /> ဖုန်းဖြင့် တိုင်ကြားရန် ({data.hotline})
                </a>
              )}

              <FakeReportBox code={data.code || code} />
            </div>
          </div>
        )}

        {/* ၂-ခ။ လိမ္မော်ရင့်ရောင် - PIN မှားရိုက်မှုများသဖြင့် ယာယီပိတ်ထားခြင်း (Locked) */}
        {data?.status === 'locked' && (
          <div style={{ backgroundColor: '#fff', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)', border: '2px solid #ea580c' }}>
            <div style={{ backgroundColor: '#ea580c', color: '#fff', padding: '28px 20px', textAlign: 'center' }}>
              <Lock size={56} style={{ marginBottom: '8px' }} />
              <h1 style={{ margin: '0 0 6px', fontSize: '22px' }}>ယာယီပိတ်ထားပါသည်</h1>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.5' }}>
                PIN နံပါတ် မှားယွင်းရိုက်ထည့်မှု များပြားသဖြင့် လုံခြုံရေးအရ ၁၅ မိနစ် ယာယီပိတ်ထားပါသည်။
              </p>
            </div>
            <div style={{ padding: '24px' }}>
              <InfoRow label="Unique Code" value={data.code || code} mono />
              <InfoRow
                label="ပြန်လည်စစ်ဆေးနိုင်မည့်အချိန်"
                value={data.locked_until ? new Date(data.locked_until).toLocaleString() : '၁၅ မိနစ်အကြာ'}
              />
            </div>
          </div>
        )}

        {/* ၃။ ခရမ်းရင့်ရောင် - ပယ်ဖျက်ထားသော ကုဒ် (Revoked) */}
        {data?.status === 'revoked' && (
          <div style={{ backgroundColor: '#fff', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)', border: '2px solid #7e22ce' }}>
            <div style={{ backgroundColor: '#7e22ce', color: '#fff', padding: '28px 20px', textAlign: 'center' }}>
              <Ban size={56} style={{ marginBottom: '8px' }} />
              <h1 style={{ margin: '0 0 6px', fontSize: '22px' }}>ပယ်ဖျက်ထားသော ကုဒ်ဖြစ်ပါသည်</h1>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.5' }}>
                ဤ QR ကုဒ် (သို့) Batch ကို ထုတ်လုပ်သူကုမ္ပဏီမှ တရားဝင် ပယ်ဖျက် (Revoke) ထားပါသည်။ ဝယ်ယူသုံးစွဲခြင်း မပြုပါရန် သတိပေးအပ်ပါသည်။
              </p>
            </div>
            <div style={{ padding: '24px' }}>
              <InfoRow label="ကုမ္ပဏီ" value={data.company_name} />
              <InfoRow label="ကုန်ပစ္စည်း" value={data.product_name} />
              <InfoRow label="Batch နံပါတ်" value={data.batch_number} />
              <InfoRow label="Unique Code" value={data.code} mono />
              {data.revoke_reason && <InfoRow label="အကြောင်းရင်း" value={data.revoke_reason} highlight />}

              {data.hotline && (
                <a
                  href={`tel:${data.hotline}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '20px', padding: '14px', backgroundColor: '#faf5ff', color: '#7e22ce', border: '1px solid #e9d5ff', borderRadius: '12px', textDecoration: 'none', fontWeight: 700 }}
                >
                  <PhoneCall size={18} /> ကုမ္ပဏီသို့ ဆက်သွယ်ရန် ({data.hotline})
                </a>
              )}

              <FakeReportBox code={data.code || code} />
            </div>
          </div>
        )}

        {/* ၄။ အနီရောင် - ကုဒ်မရှိပါ */}
        {data?.status === 'invalid' && (
          <div style={{ backgroundColor: '#fff', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.08)', border: '2px solid #dc2626', padding: '32px 24px', textAlign: 'center' }}>
            <XCircle size={56} color="#dc2626" style={{ marginBottom: '12px' }} />
            <h1 style={{ color: '#dc2626', margin: '0 0 8px', fontSize: '24px' }}>ကုဒ်မမှန်ကန်ပါ</h1>
            <p style={{ color: '#475569', fontSize: '15px', lineHeight: '1.6' }}>
              <strong>{code}</strong> သည် စနစ်ထဲတွင် မရှိပါ။ အတုဖြစ်နိုင်ပါသည်။
            </p>
            <div style={{ textAlign: 'left' }}>
              <FakeReportBox code={code} />
            </div>
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <a href="/" style={{ color: '#475569', fontSize: '14px', textDecoration: 'none' }}>← နောက်ထပ် ကုဒ်တစ်ခု စစ်ဆေးရန်</a>
        </div>
      </div>
    </div>
  );
}

// ဝယ်သူမှ အတုတိုင်ကြားသည့် ဖောင်
function FakeReportBox({ code }: { code: string }) {
  const [open, setOpen] = useState(false);
  const [shopName, setShopName] = useState('');
  const [township, setTownship] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim() || !township.trim()) return;
    setSubmitting(true);

    const { error } = await supabase.rpc('submit_fake_report', {
      p_code: code,
      p_shop_name: shopName.trim(),
      p_township: township.trim(),
      p_reporter_phone: phone.trim(),
      p_notes: notes.trim(),
    });

    setSubmitting(false);
    if (error) {
      alert('တိုင်ကြားချက် ပေးပို့ရာတွင် အမှားဖြစ်နေပါသည်: ' + error.message);
    } else {
      setSubmitted(true);
    }
  };

  if (submitted) {
    return (
      <div style={{ marginTop: '16px', padding: '16px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', color: '#15803d', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <CheckCircle2 size={22} style={{ flexShrink: 0 }} />
        <div>
          <strong>တိုင်ကြားချက် ပေးပို့ပြီးပါပြီ။</strong>
          <div style={{ fontSize: '12px', marginTop: '2px' }}>ကုမ္ပဏီမှ အမြန်ဆုံး စစ်ဆေးအရေးယူသွားပါမည်။ ကျေးဇူးတင်ပါသည်။</div>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{ width: '100%', marginTop: '12px', padding: '12px', backgroundColor: '#0f172a', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: 600, fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
      >
        <Flag size={16} /> ဝယ်ယူခဲ့သည့် ဆိုင်ကို အတုတိုင်ကြားမည်
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginTop: '16px', padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
      <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '12px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <Flag size={16} color="#dc2626" /> အတုတိုင်ကြားရန် ဖောင်
      </div>
      <div style={{ marginBottom: '10px' }}>
        <label style={reportLabelStyle}>ဝယ်ယူခဲ့သည့် ဆိုင်အမည် *</label>
        <input required style={reportInputStyle} placeholder="ဥပမာ - ရွှေမြန်မာ စတိုး" value={shopName} onChange={(e) => setShopName(e.target.value)} />
      </div>
      <div style={{ marginBottom: '10px' }}>
        <label style={reportLabelStyle}>မြို့နယ် / လိပ်စာ *</label>
        <input required style={reportInputStyle} placeholder="ဥပမာ - ချမ်းအေးသာစံမြို့နယ်၊ မန္တလေး" value={township} onChange={(e) => setTownship(e.target.value)} />
      </div>
      <div style={{ marginBottom: '10px' }}>
        <label style={reportLabelStyle}>ဆက်သွယ်ရန် ဖုန်းနံပါတ် (မဖြစ်မနေ မဟုတ်ပါ)</label>
        <input style={reportInputStyle} placeholder="09-xxxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div style={{ marginBottom: '12px' }}>
        <label style={reportLabelStyle}>ထပ်ဆောင်း မှတ်ချက်</label>
        <textarea rows={2} style={reportInputStyle} placeholder="ဥပမာ - အဖုံးတံဆိပ် ပွန်းနေသည်..." value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          type="submit"
          disabled={submitting}
          style={{ flex: 1, padding: '10px', backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
        >
          <Send size={14} /> {submitting ? 'ပေးပို့နေပါသည်...' : 'တိုင်ကြားချက် ပေးပို့မည်'}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          style={{ padding: '10px 14px', backgroundColor: '#e2e8f0', color: '#334155', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
        >
          ပိတ်မည်
        </button>
      </div>
    </form>
  );
}

function InfoRow({ label, value, mono, highlight }: { label: string; value?: string; mono?: boolean; highlight?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f1f5f9', fontSize: '14px', gap: '12px' }}>
      <span style={{ color: '#64748b' }}>{label}</span>
      <span style={{ fontWeight: highlight ? 700 : 600, color: highlight ? '#dc2626' : '#0f172a', fontFamily: mono ? 'monospace' : 'inherit', textAlign: 'right' }}>
        {value || '-'}
      </span>
    </div>
  );
}

const reportLabelStyle: React.CSSProperties = { display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' };
const reportInputStyle: React.CSSProperties = { width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box', fontFamily: 'inherit' };