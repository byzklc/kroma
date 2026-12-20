# kroma

Dijital sanatçılar ve çizerler için topluluk + komisyon takip platformu.
**Next.js (App Router) · TypeScript · Tailwind CSS v4 · Prisma 6 · PostgreSQL**

## Özellikler

| Bölüm | Açıklama |
|---|---|
| Kimlik doğrulama | Kayıt / giriş, bcrypt ile hashlenmiş şifre, imzalı `httpOnly` çerez oturumu |
| Keşfet `/` | Kategori filtreli masonry galeri, çizim paylaşma, yorumlar (ekle/düzenle/sil), topluluk anketleri |
| Profil `/profile/[username]` | Bio, takipçi/takip sayıları, portfolyo, takip et, DM gönder |
| Challenge `/challenges` | Haftanın resmi teması, topluluk challenge'ları (CRUD), challenge'a çizim gönderme |
| Mesajlar `/messages` | Veritabanı tabanlı DM kutusu, okundu bilgisi, mesaj düzenle/sil, 6 sn polling |
| Stüdyo `/studio` | Özel komisyon paneli: KPI kartları, durum sekmeleri, arama, kart ve Kanban görünümü |

## Gereksinimler

- Node.js 20+
- PostgreSQL 14+ (yerel veya Neon / Supabase / Vercel Postgres gibi bir servis)

## Yerel kurulum

```bash
npm install
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
# .env içindeki DATABASE_URL ve SESSION_SECRET değerlerini düzenle

npm run db:push               # şemayı veritabanına uygular
npm run db:seed               # örnek veriyi yükler
npm run dev
```

Uygulama <http://localhost:3000> adresinde açılır.

> Windows PowerShell'de betik çalıştırma engeli varsa `npm` yerine `npm.cmd`, `npx` yerine `npx.cmd` kullan.

### Ortam değişkenleri

| Değişken | Açıklama |
|---|---|
| `DATABASE_URL` | PostgreSQL bağlantı adresi |
| `SESSION_SECRET` | Oturum çerezini imzalamak için **en az 32 karakterlik** rastgele metin |

Güvenli bir `SESSION_SECRET` üretmek için:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Demo hesapları

`npm run db:seed` sonrası (hepsinin şifresi `kroma123`):

| E-posta | Kullanıcı adı |
|---|---|
| `elif@kroma.app` | `elifciz` (komisyon verileri bu hesapta) |
| `mert@kroma.app` | `mertpixel` |
| `zeynep@kroma.app` | `zeynepart` |

> `db:seed` önce tüm tabloları temizler. **Canlı veritabanında çalıştırma.**

## Komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Üretim derlemesi |
| `npm run start` | Üretim sunucusu |
| `npm run lint` | ESLint |
| `npm run db:push` | Prisma şemasını veritabanına uygular |
| `npm run db:seed` | Örnek veriyi yükler |

## GitHub'a yükleme

```bash
git init
git add .
git commit -m "kroma: ilk sürüm"
git branch -M main
git remote add origin https://github.com/<kullanici>/kroma.git
git push -u origin main
```

`.env` dosyası `.gitignore` içinde olduğu için repoya **gitmez**; gizli bilgileri asla commit etme.

## Vercel'e deploy

1. **Veritabanı hazırla.** Vercel'de dosya sistemi kalıcı değildir; barındırılan bir PostgreSQL gerekir
   (Neon, Supabase veya Vercel Marketplace'ten Postgres). Sunucusuz ortamda bağlantı sayısını
   düşük tutmak için sağlayıcının **pooled / pgbouncer** bağlantı adresini kullan.
2. **Repoyu içe aktar.** [vercel.com/new](https://vercel.com/new) üzerinden GitHub reposunu seç.
   Framework otomatik olarak *Next.js* algılanır.
3. **Environment Variables** bölümüne ekle:
   - `DATABASE_URL`
   - `SESSION_SECRET` (yerelden farklı, yeni üretilmiş bir değer)
4. **Deploy** et. `postinstall` betiği `prisma generate` komutunu otomatik çalıştırır.
5. **Şemayı canlı veritabanına uygula** (ilk deploy'dan önce, kendi bilgisayarından bir kez):

   ```bash
   # PowerShell
   $env:DATABASE_URL="<canlı bağlantı adresi>"; npx prisma db push
   # İsteğe bağlı demo verisi (canlıdaki tüm veriyi siler!):
   # npx prisma db seed
   ```

   Şema değişikliklerini sürümlemek istersen `prisma migrate dev` / `prisma migrate deploy`
   akışına geçebilirsin.

### Deploy kontrol listesi

- [ ] `npm run build` yerelde hatasız geçiyor
- [ ] Vercel'de `DATABASE_URL` ve `SESSION_SECRET` tanımlı
- [ ] Canlı veritabanına `prisma db push` uygulandı
- [ ] Görseller harici URL ile eklendiği için (dosya yükleme yok) paylaşılan görsel adresleri herkese açık olmalı

## Proje yapısı

```
app/
  (auth)/login, register     Giriş / kayıt sayfaları
  (app)/                     Oturum gerektiren sayfalar (sidebar ile)
    page.tsx                 Keşfet
    artwork/[id]             Çizim detayı + yorumlar
    challenges, challenges/[id]
    messages, studio
    profile/[username]
  actions/                   Server Action'lar (auth, artworks, comments, polls, ...)
components/                  UI bileşenleri
lib/                         prisma, session, auth, doğrulama şemaları, yardımcılar
prisma/                      schema.prisma ve seed.ts
```

## Güvenlik notları

- Şifreler bcrypt (cost 12) ile hashlenir; oturum çerezi HMAC-SHA256 ile imzalanır, `httpOnly` ve `sameSite=lax`'tir (üretimde `secure`).
- Her Server Action oturumu yeniden doğrular; düzenleme/silme sorguları sahiplik (`authorId`, `ownerId`, `creatorId`, `senderId`) koşuluyla çalışır.
- Girdiler zod ile sunucuda doğrulanır. Komisyon verileri yalnızca sahibine gösterilir.
- Bu sürümde giriş denemeleri için hız sınırı (rate limit) yoktur; canlı kullanımda eklenmesi önerilir.
