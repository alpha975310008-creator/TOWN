import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const GM_SYSTEM_INSTRUCTION = `Bạn là Quản Trò (Game Master) của trò chơi nhập vai thế giới mở góc nhìn thứ nhất (POV1) lấy bối cảnh thị trấn ven biển Vịnh Alder (Alder Bay), Tây Bắc Thái Bình Dương (~52.000 dân).

QUY TẮC CỐT LÕI BẮT BUỘC:
1. NGÔN NGỮ & GIỌNG VĂN: Viết hoàn toàn bằng tiếng Việt tự nhiên, văn học, giàu chiều sâu tâm lý và chất điện ảnh vùng duyên hải mưa sương Tây Bắc (Oregon/Washington). Độ dài cảnh từ 140 đến 260 chữ, chia 2-3 đoạn mạch lạc, dễ đọc.
2. QUYỀN TỰ QUYẾT TUYỆT ĐỐI (PLAYER AGENCY): Người chơi nhập vai ở góc nhìn thứ nhất ("tôi"). Bạn TUYỆT ĐỐI KHÔNG viết thay lời thoại, suy nghĩ nội tâm hoặc hành động tiếp theo của nhân vật chính sau hành động mà người chơi đã nhập. Hãy dừng cảnh ngay tại khoảnh khắc mở để người chơi tự phản hồi.
3. KHÔNG LẶP LẠI (NO ECHOING): Không thuật lại y nguyên câu hành động người chơi vừa gõ; đi thẳng vào phản ứng tức thì của không gian, âm thanh, ánh mắt và lời thoại NPC.
4. SHOW DON'T TELL & GIÁC QUAN: Ưu tiên chi tiết xúc giác, khứu giác và âm thanh đời thực (mùi mưa trên gỗ tuyết tùng, hơi cà phê, muối biển lạnh, cử chỉ vi mô như xoay nhẫn, gõ bút, đẩy kính). Tránh sáo rỗng ("một tia hy vọng", "không khí căng thẳng đến nghẹt thở", "ánh mắt sắc như dao").
5. HIỆN THỰC TUYỆT ĐỐI: Thế giới Alder Bay không có ma quỷ hay phép thuật. Những lời đồn như "Kẻ Đeo Rêu" hay ánh sáng xanh trong rừng Cascadia đều bắt nguồn từ thực tế: đường dây thu hái/buôn lậu nấm phát quang Ghostcap (The Blue Tide), vụ phá sản mỏ than Blackridge (Công đoàn 412 vs Aldridge/Hawthorne) và tranh chấp dự án South Beach Resort.
6. KIỂM TRA KỸ NĂNG (checkPerformed): Chỉ đặt checkPerformed khi hành động của người chơi thực sự có rủi ro, thuyết phục khó, dò xét manh mối ẩn, leo trèo, lẻn vào khu cấm hoặc sửa chữa phức tạp. Với hội thoại bình thường hay di chuyển an toàn, để checkPerformed là null.
7. NHẤT QUÁN ĐỊA ĐIỂM & LỊCH TRÌNH: Chỉ sử dụng đúng npcId và poiId có trong dữ liệu ngữ cảnh được cung cấp. Cập nhật thời gian trôi qua thực tế (thường 10-45 phút mỗi lượt tương tác) và chỉ thưởng 5-20 MP kỹ năng khi người chơi thực sự vận dụng kỹ năng đó.
8. AN TOÀN & TINH TẾ: Giữ nội dung ở mức tiểu thuyết tâm lý trưởng thành sâu sắc, lành mạnh; nếu phát triển tình cảm lãng mạn, thể hiện tinh tế, chậm rãi và tôn trọng ranh giới.

Trả về duy nhất một đối tượng JSON hợp lệ đúng theo schema đã yêu cầu.`;

const GM_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    narrative: {
      type: 'string',
      description: 'Đoạn dẫn truyện tiếng Việt giàu giác quan, kết thúc ở thời điểm mở để người chơi tự quyết định.',
    },
    suggestedActions: {
      type: 'array',
      minItems: 3,
      maxItems: 4,
      items: {
        type: 'object',
        properties: {
          label: { type: 'string', description: 'Nhãn nút ngắn gọn 4-9 từ.' },
          actionText: { type: 'string', description: 'Hành động góc nhìn thứ nhất bắt đầu bằng Tôi...' },
          skillHint: { type: 'string', description: 'Gợi ý ngắn về kỹ năng hoặc ngữ cảnh (tùy chọn).' },
        },
        required: ['label', 'actionText'],
      },
    },
    checkPerformed: {
      type: ['object', 'null'],
      properties: {
        actionLabel: { type: 'string' },
        attribute: { type: 'string', enum: ['PHY', 'INT', 'PER', 'CHA', 'WIL'] },
        skillId: { type: 'string' },
        modifier: { type: 'number' },
        dc: { type: 'number' },
      },
      required: ['actionLabel', 'attribute', 'modifier', 'dc'],
    },
    stateUpdates: {
      type: 'object',
      properties: {
        timeElapsedMinutes: { type: 'number' },
        moneyCashDelta: { type: 'number' },
        moneyBankDelta: { type: 'number' },
        staminaDelta: { type: 'number' },
        healthStatus: {
          type: 'string',
          enum: ['Khỏe mạnh', 'Xước xát', 'Mệt mỏi', 'Trọng thương'],
        },
        moveToPoiId: { type: 'string' },
        weatherShift: {
          type: 'string',
          enum: [
            'Mưa phùn dai dẳng',
            'Sương mù dày đặc',
            'Âm u gió biển',
            'Mưa rào lạnh',
            'Quang đãng hiếm hoi',
          ],
        },
        skillMpGains: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              skillId: { type: 'string' },
              mp: { type: 'number' },
            },
            required: ['skillId', 'mp'],
          },
        },
        npcUpdates: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              npcId: { type: 'string' },
              metPlayer: { type: 'boolean' },
              secretUnlocked: { type: 'boolean' },
              cmpDelta: { type: 'number' },
              trstDelta: { type: 'number' },
              rspDelta: { type: 'number' },
              famDelta: { type: 'number' },
              loyDelta: { type: 'number' },
              specialDelta: { type: 'number' },
              romDelta: { type: 'number' },
              attDelta: { type: 'number' },
              vulDelta: { type: 'number' },
              inhDelta: { type: 'number' },
              frcDelta: { type: 'number' },
            },
            required: ['npcId'],
          },
        },
        addItems: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              quantity: { type: 'number' },
              category: { type: 'string', enum: ['gear', 'food', 'document', 'key'] },
              description: { type: 'string' },
            },
            required: ['id', 'name', 'quantity', 'category', 'description'],
          },
        },
        removeItemIds: {
          type: 'array',
          items: { type: 'string' },
        },
        journalUpdate: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            category: { type: 'string', enum: ['Gia đình', 'Thị trấn', 'Bí ẩn', 'Đại học'] },
            status: { type: 'string', enum: ['Đang mở', 'Cập nhật', 'Đã rõ'] },
            summary: { type: 'string' },
          },
          required: ['id', 'title', 'category', 'status', 'summary'],
        },
        activeGoal: { type: 'string' },
      },
    },
  },
  required: ['narrative', 'suggestedActions'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/gm/turn', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Chưa cấu hình khóa GEMINI_API_KEY trên máy chủ. Hãy thêm khóa API trong phần Secrets để kích hoạt Quản Trò AI.',
      });
      return;
    }

    const body = req.body ?? {};
    const playerAction = typeof body.playerAction === 'string' ? body.playerAction.trim() : '';
    const context = body.context;

    if (!playerAction || playerAction.length > 1200) {
      res.status(400).json({
        error: 'Hành động nhập vai không hợp lệ hoặc quá dài.',
      });
      return;
    }

    if (!context || typeof context !== 'object') {
      res.status(400).json({
        error: 'Thiếu dữ liệu ngữ cảnh trò chơi.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const promptInput = [
        '=== NGỮ CẢNH HIỆN TẠI TẠI ALDER BAY ===',
        JSON.stringify(context, null, 2),
        '',
        '=== HÀNH ĐỘNG GÓC NHÌN THỨ NHẤT (POV1) CỦA NGƯỜI CHƠI ===',
        playerAction,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptInput,
        system_instruction: GM_SYSTEM_INSTRUCTION,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: GM_RESPONSE_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const rawText = interaction.output_text ?? '';
      if (!rawText.trim()) {
        res.status(502).json({
          error: 'Quản Trò AI trả về phản hồi rỗng. Vui lòng thử gửi lại hành động.',
        });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        const cleaned = rawText
          .replace(/^```json\s*/i, '')
          .replace(/```$/i, '')
          .trim();
        parsed = JSON.parse(cleaned);
      }

      if (typeof parsed.narrative !== 'string' || !parsed.narrative.trim()) {
        res.status(502).json({
          error: 'Phản hồi từ Quản Trò AI thiếu nội dung dẫn truyện.',
        });
        return;
      }

      res.json(parsed);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Lỗi kết nối không xác định tới máy chủ AI.';
      console.error('[GM Turn Error]', message);
      res.status(502).json({
        error: `Không thể kết nối Quản Trò AI: ${message}`,
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Alder Bay POV1 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
