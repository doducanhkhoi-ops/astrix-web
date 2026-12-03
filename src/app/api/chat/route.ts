import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createFeedbackRecord, readDb } from '@/lib/server-db';
import { ASTRIX_CHARMS, formatVND } from '@/data/catalog';

const FREE_CHAT_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest'
];

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

interface AiChatDecision {
  reply: string;
  needsEscalation: boolean;
  suggestedChannel: 'zalo' | 'messenger';
  summaryForAdmin?: string;
}

function scriptedQuickReply(message: string): AiChatDecision | null {
  const q = message.trim().toLowerCase();

  if (q === 'hướng dẫn đo size' || q === 'đo size') {
    return {
      reply:
        'Hướng dẫn đo size nhanh tại ASTRIX:\n- Dây chuyền: 40cm (sát cổ), 42cm (ngang xương quai xanh), 45cm (rủ nhẹ).\n- Vòng tay: quấn thước dây sát cổ tay + 1cm (nữ phổ biến 15cm).\n- Nhẫn: đo đường kính lòng trong (15mm - 18mm).\nBạn được hỗ trợ chỉnh size miễn phí trong 7 ngày đầu. Nếu cần tư vấn size theo cân nặng/chiều cao, cứ nhắn thêm cho mình nhé!',
      needsEscalation: false,
      suggestedChannel: 'zalo'
    };
  }

  if (q === 'phí ship & bảo hành' || q === 'phí ship' || q === 'bảo hành') {
    return {
      reply:
        'Chính sách giao hàng & bảo hành ASTRIX:\n- Phí ship: Miễn phí cho đơn từ 600.000đ (đơn dưới 600.000đ phí ship 30.000đ toàn quốc).\n- Thời gian chế tác bạc 925 thủ công: 3 - 5 ngày, gửi ảnh thật qua Zalo duyệt trước khi giao.\n- Bảo hành: Làm sáng bạc miễn phí trọn đời và chỉnh size miễn phí trong 7 ngày đầu.',
      needsEscalation: false,
      suggestedChannel: 'zalo'
    };
  }

  if (q === 'tư vấn phối charm 3d' || q === 'phối charm 3d') {
    return {
      reply:
        'Bạn có thể tự thiết kế tại mục Studio 3D theo 3 bước:\n1. Chọn mẫu bạc 925 (Vòng cổ, Vòng tay bạc hoặc Vòng tay đá) và kích cỡ.\n2. Chọn tối đa 28 đá & charm (Sao Bạc 925, Mặt Trăng Xà Cừ, Thạch Anh Hồng, Đá Aquamarine, Đá Mặt Trăng...).\n3. Xoay mô hình 3D 360 độ để xem trước và thêm thẳng vào giỏ hàng.\nNếu muốn gợi ý combo theo phong cách hoặc ngân sách cụ thể, bạn cứ nhắn để mình tư vấn riêng cho bạn nhé!',
      needsEscalation: false,
      suggestedChannel: 'zalo'
    };
  }

  if (q === 'tôi muốn gặp nhân viên' || q === 'gặp nhân viên') {
    return {
      reply:
        'Mình đã ghi nhận yêu cầu hỗ trợ của bạn. Bạn có thể bấm nút Zalo hoặc Messenger bên dưới để kết nối trực tiếp với nhân viên ASTRIX ngay nhé.',
      needsEscalation: true,
      suggestedChannel: 'zalo',
      summaryForAdmin: 'Khách bấm nút yêu cầu gặp nhân viên trực tiếp'
    };
  }

  return null;
}

function fallbackReply(message: string): AiChatDecision {
  const q = message.toLowerCase();
  if (q.includes('size') || q.includes('kích cỡ') || q.includes('đo')) {
    return scriptedQuickReply('hướng dẫn đo size')!;
  }
  if (q.includes('ship') || q.includes('giao') || q.includes('bảo hành') || q.includes('đổi')) {
    return scriptedQuickReply('phí ship & bảo hành')!;
  }
  if (q.includes('charm') || q.includes('3d') || q.includes('studio')) {
    return scriptedQuickReply('tư vấn phối charm 3d')!;
  }
  if (q.includes('đơn hàng') || q.includes('tra cứu') || q.includes('theo dõi')) {
    return {
      reply:
        'Bạn có thể xem tiến độ đơn hàng 5 bước tại mục Đơn hàng. Nếu cần thay đổi địa chỉ, hủy đơn hoặc kiểm tra mã vận đơn gấp, mình sẽ chuyển tiếp ngay cho nhân viên hỗ trợ qua Zalo hoặc Messenger nhé!',
      needsEscalation: true,
      suggestedChannel: 'zalo',
      summaryForAdmin: `Khách cần hỗ trợ về đơn hàng: "${message}"`
    };
  }
  if (
    q.includes('nhân viên') ||
    q.includes('admin') ||
    q.includes('khiếu nại') ||
    q.includes('lỗi') ||
    q.includes('sỉ') ||
    q.includes('số lượng lớn') ||
    q.includes('hủy') ||
    q.includes('hoàn tiền')
  ) {
    return {
      reply:
        'Yêu cầu này cần nhân viên ASTRIX trực tiếp xử lý để hỗ trợ bạn tốt nhất. Mình đã ghi nhận yêu cầu, bạn có thể bấm nút Zalo hoặc Messenger bên dưới để kết nối trực tiếp ngay nhé.',
      needsEscalation: true,
      suggestedChannel: 'zalo',
      summaryForAdmin: `Khách yêu cầu gặp nhân viên / xử lý đặc biệt: "${message}"`
    };
  }
  return {
    reply:
      'Chào bạn! Mình là tư vấn viên của ASTRIX. Mình có thể hỗ trợ chọn mẫu, đo size, chính sách bảo hành/giao hàng hoặc hướng dẫn phối charm 3D. Nếu có yêu cầu riêng (đặt số lượng lớn, sửa đơn, khiếu nại), mình sẽ chuyển ngay qua Zalo hoặc Messenger cho nhân viên hỗ trợ nhé!',
    needsEscalation: false,
    suggestedChannel: 'zalo'
  };
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = await checkRateLimit(`chat:${ip}`, 25, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: 'Bạn đang nhắn tin quá nhanh. Vui lòng thử lại sau ít phút hoặc liên hệ Zalo ASTRIX.' },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      message?: string;
      history?: ChatMsg[];
      customerName?: string;
      contact?: string;
      forceEscalate?: boolean;
      channel?: 'zalo' | 'messenger';
    };

    const message = body.message?.trim() || '';
    if (!message) {
      return NextResponse.json({ ok: false, message: 'Vui lòng nhập nội dung câu hỏi.' }, { status: 400 });
    }

    const db = await readDb();
    const { settings } = db;

    // Direct escalation triggered by user button
    if (body.forceEscalate) {
      const channel: 'zalo' | 'messenger' = body.channel === 'messenger' ? 'messenger' : 'zalo';
      const ticket = {
        id: `FB-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        type: 'chat_escalation' as const,
        customerName: body.customerName?.trim() || 'Khách từ Chatbox Web',
        contact: body.contact?.trim() || undefined,
        message: `[Khách chuyển tiếp qua ${channel.toUpperCase()}] ${message}`,
        channel,
        status: 'open' as const,
        createdAt: new Date().toISOString()
      };
      await createFeedbackRecord(ticket);
      return NextResponse.json({
        ok: true,
        reply: `Mình đã ghi nhận yêu cầu của bạn (mã #${ticket.id}). Bạn có thể bấm nút bên dưới để mở ${channel === 'zalo' ? 'Zalo' : 'Messenger'} chat trực tiếp với nhân viên ASTRIX nhé.`,
        needsEscalation: true,
        ticketId: ticket.id,
        suggestedChannel: channel,
        handoffMessage: `Xin chào ASTRIX, tôi cần hỗ trợ (mã #${ticket.id}): ${message}`,
        zaloUrl: settings.zaloUrl,
        messengerUrl: settings.messengerUrl
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    let decision: AiChatDecision | null = scriptedQuickReply(message);

    if (!decision && apiKey) {
      const catalogContext = db.products
        .filter((p) => p.active)
        .map((p) => `- ${p.name} (${p.sku}, ${p.categoryLabel}): ${formatVND(p.price)}, tồn kho: ${p.stock}, size: ${p.sizes.join('/')}, hỗ trợ phối charm: ${p.charmSupported ? 'Có' : 'Không'}`)
        .join('\n');

      const charmContext = ASTRIX_CHARMS.map((c) => `${c.name} (${formatVND(c.price)})`).join(', ');

      const historyText = (body.history || [])
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Khách' : 'ASTRIX AI'}: ${m.text}`)
        .join('\n');

      const prompt = `Bạn là nhân viên tư vấn của thương hiệu trang sức bạc 925 thủ công ASTRIX ("Wear Your Own Constellation") tại TP.HCM.
Trả lời tự nhiên như người bán hàng thật, thân thiện, ngắn gọn, dễ hiểu. TUYỆT ĐỐI không dùng dấu gạch dài (— hay –), chỉ dùng dấu gạch ngang thường (-), dấu phẩy hoặc xuống dòng.

Kiến thức cửa hàng ASTRIX để trả lời mọi câu hỏi của khách:
- Thương hiệu & chất liệu: Chuyên trang sức Bạc 925 chuẩn tuổi chế tác thủ công (an toàn cho da nhạy cảm, không bán vàng/mạ vàng), kết hợp đá bán quý tự nhiên và charm xà cừ.
- Đóng gói & quà tặng: Kèm hộp nhung, khăn lau bạc, phiếu bảo hành và thiệp viết tay miễn phí theo lời nhắn. Khắc tên tag bạc/lòng nhẫn miễn phí (tối đa 8 ký tự).
- Giao hàng & thanh toán: Freeship đơn từ 600.000đ (dưới 600K phí ship 30.000đ). Chế tác thủ công 3-5 ngày, gửi ảnh thật qua Zalo duyệt trước khi giao. Hỗ trợ thanh toán trực tuyến (Chuyển khoản / Ví điện tử) và COD.
- Bảo hành & đổi size: Chỉnh size miễn phí trong 7 ngày đầu, bảo hành làm sáng bạc miễn phí trọn đời.
- Bảo quản bạc: Tránh tiếp xúc trực tiếp hóa chất mạnh (nước hoa, thuốc tẩy, hồ bơi), lau nhẹ bằng khăn bạc đi kèm sau khi đeo và cất trong túi zip/hộp nhung.
- Kênh liên hệ trực tiếp: Zalo 0786 398 998 (${settings.zaloUrl}), Messenger (${settings.messengerUrl}).
- Danh mục sản phẩm hiện có:
${catalogContext}
- Đá & Charm phối thêm: ${charmContext}
- Tính năng web: Khách có thể tự phối tối đa 28 đá/charm và xem xoay 3D tại Studio 3D, theo dõi tiến độ đơn hàng tại Đơn hàng, xem câu chuyện & chính sách bảo hành tại Câu chuyện.

Quy tắc chuyển tiếp Admin (needsEscalation = true):
CHỈ đặt needsEscalation = true khi khách gặp vấn đề bạn không thể tự xử lý: sửa/hủy đơn đã đặt, khiếu nại sản phẩm lỗi, đặt số lượng lớn/chiết khấu, yêu cầu thiết kế riêng ngoài danh mục, hoặc khách muốn nói chuyện trực tiếp với nhân viên qua Zalo/Messenger.

Lịch sử hội thoại gần nhất:
${historyText || '(Chưa có)'}

Tin nhắn mới của khách: "${message}"

Trả về DUY NHẤT JSON hợp lệ:
{"reply": "câu trả lời tiếng Việt tự nhiên, ngắn gọn, không dùng gạch dài", "needsEscalation": false, "suggestedChannel": "zalo", "summaryForAdmin": "tóm tắt ngắn cho admin nếu needsEscalation là true"}`;

      for (const model of FREE_CHAT_MODELS) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(6500),
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: 'application/json' }
              })
            }
          );
          if (res.ok) {
            const json = await res.json();
            const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            const parsed = JSON.parse(raw) as Partial<AiChatDecision>;
            if (parsed.reply) {
              decision = {
                reply: parsed.reply,
                needsEscalation: Boolean(parsed.needsEscalation),
                suggestedChannel: parsed.suggestedChannel === 'messenger' ? 'messenger' : 'zalo',
                summaryForAdmin: parsed.summaryForAdmin
              };
              break;
            }
          }
        } catch {
          // Try next model
        }
      }
    }

    if (!decision) {
      decision = fallbackReply(message);
    }

    let ticketId: string | undefined;
    if (decision.needsEscalation) {
      ticketId = `FB-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      await createFeedbackRecord({
        id: ticketId,
        type: 'chat_escalation',
        customerName: body.customerName?.trim() || 'Khách từ Chatbox AI',
        contact: body.contact?.trim() || undefined,
        message: `[AI chuyển tiếp] ${decision.summaryForAdmin || message}`,
        channel: decision.suggestedChannel,
        status: 'open',
        createdAt: new Date().toISOString()
      });
    }

    return NextResponse.json({
      ok: true,
      reply: decision.reply,
      needsEscalation: decision.needsEscalation,
      ticketId,
      suggestedChannel: decision.suggestedChannel,
      handoffMessage: decision.needsEscalation
        ? `Xin chào ASTRIX, tôi cần hỗ trợ${ticketId ? ` (mã #${ticketId})` : ''}: ${decision.summaryForAdmin || message}`
        : undefined,
      zaloUrl: settings.zaloUrl,
      messengerUrl: settings.messengerUrl
    });
  } catch {
    return NextResponse.json({ ok: false, message: 'Không thể xử lý tin nhắn lúc này.' }, { status: 500 });
  }
}
