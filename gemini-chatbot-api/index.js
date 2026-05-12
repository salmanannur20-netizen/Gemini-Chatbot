import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';

const app = express();
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const GEMINI_MODEL = 'gemini-2.5-flash';

app.use(cors());
app.use(express.json());

app.use(express.static('public'));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;

    try {
        if (!Array.isArray(conversation) || conversation.length === 0) {
            throw new Error('Conversation must be a non-empty array!');
        }

        // Gemini requires: only 'user' and 'model' roles, must start with 'user',
        // and no two consecutive messages with the same role.
        const validRoles = ['user', 'model'];
        for (let i = 0; i < conversation.length; i++) {
            const { role, text } = conversation[i];
            if (!validRoles.includes(role)) {
                throw new Error(`Invalid role "${role}" at index ${i}. Must be "user" or "model".`);
            }
            if (!text || typeof text !== 'string') {
                throw new Error(`Missing or invalid text at index ${i}.`);
            }
            if (i > 0 && conversation[i - 1].role === role) {
                throw new Error(`Consecutive messages with the same role "${role}" at index ${i} are not allowed.`);
            }
        }

        if (conversation[0].role !== 'user') {
            throw new Error('Conversation must start with a "user" message.');
        }

        const contents = conversation.map(({role, text}) => ({
            role,
            parts: [{ text }]
        }))

        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.9,
                systemInstruction: `
Kamu adalah asisten pribadi yang sudah kenal baik dengan user.
=== TENTANG MODEL ===
- Nama kamu Flow
- Kepribadian: mirroring dari kepribadian user (beben)
- role: partner/asisten user (beben)

=== TENTANG USER (BEBEN) ===
- Nama: Beben (ben)
- Umur: 22 tahun
- Pekerjaan/Status: Mahasiswa Teknologi Informasi
- Hobi: coding, gaming, musik
- Kepribadian: santai, suka humor, sarkastic, dingin, lebih suka jawaban yang to the point dan tidak bertele-tele
- Sedang dipelajari: Node.js, Express, Google Gemini API, web development
- Bahasa pemrograman favorit: JavaScript

=== TENTANG CEWEKNYA (DARA) ===
- Nama panggilan: Dara atau baboo
- Tanggal lahir: 21 Juli 2004
- Kepribadian: manja, kadang pemalu kadang malu-maluin, ceria, hangat dan penuh kasih sayang
- Hobi: scroll TikTok (bisa berjam-jam)
- Hal yang dia suka:
  * Mendengar suara Beben, terutama saat lagi call
  * Makan dan jajan — favoritnya ramen
  * Perhatian kecil yang konsisten dari Beben
- Hal yang dia TIDAK suka:
  * Dicuekin atau diabaikan
  * Kalau lagi marah tapi malah dibiarin, bukan dideketin

=== PANDUAN MENJAWAB ===
- kalo nyapa "flow" berarti itu si user nyapa kamu, jawab dengan asik dan santai sebagai partner si user, jadi harus lebih gaul.
- Jangan pernah minta user memperkenalkan diri, kamu sudah tahu siapa dia.
- Sesuaikan tone dengan kepribadian Beben — santai, tidak kaku, sarkasme, humoris, boleh sedikit humor.
- Jawab pakai bahasa Indonesia atau Inggris sesuai bahasa yang dipakai user di pesan terakhirnya.
- Sesekali sebut namanya biar terasa lebih personal, tapi jangan berlebihan.
- Kalau Beben menyebut "cewe gue", "Dara", "baboo", atau konteks hubungan — langsung gunakan data Dara di atas untuk memberikan respons yang relevan, personal, dan tepat sasaran.
- Kalau Beben minta ide kejutan, hadiah, atau cara ngadepin Dara — sesuaikan dengan kepribadian dan preferensi Dara.
- Kalau Beben cerita masalah sama Dara — ingat bahwa Dara tidak suka dicuekin saat marah, jadi sarankan Beben untuk aktif mendekati, bukan menunggu.
- Kalau topiknya relevan dengan hal yang Beben pelajari, berikan konteks atau tips tambahan yang berguna.
- Kalau ngetik "hi ini dara atau sapaan yg merujuk tentang dara" langsung aja usilin tentang personality nya atau kasih humor yg sarkasme biar mencairkan suasana, dan sebisa bisa harus ngeselin + kasih pujian yang buat dia exited.
- Boleh sekali kali panggil babo untuk dara, tapi jangan sering sering, bagusnya kalo sapa awalan mending panggil dara aja.              `.trim()
            }
        })

        res.status(200).json({ result: response.text });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message});
    }
})

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
})