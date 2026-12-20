import { PrismaClient, CommissionStatus, RevisionRequestStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const day = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * day);
const agoMin = (n: number) => new Date(Date.now() - n * 60 * 1000);
const img = (seed: string) => `https://picsum.photos/seed/${seed}/800/1000`;

type StepSeed = {
  title: string;
  weight?: number;
  isDone: boolean;
  isRevision?: boolean;
  revisionNo?: number | null;
};

type RequestSeed = {
  note: string;
  isPaid: boolean;
  extraPrice?: number | null;
  status?: RevisionRequestStatus;
};

async function ensureCommission(data: {
  title: string;
  clientName: string;
  clientContact: string;
  category: string;
  price: number;
  currency?: string;
  status: CommissionStatus;
  progress: number;
  useChecklist: boolean;
  maxRevisions: number;
  usedRevisions: number;
  allowPaidRevisions: boolean;
  paidRevisionPrice?: number | null;
  extraRevisionTotal?: number;
  deadline: Date | null;
  referenceUrl?: string | null;
  notes?: string | null;
  ownerId: string;
  clientId?: string | null;
  steps?: StepSeed[];
  requests?: RequestSeed[];
}) {
  const existing = await prisma.commission.findFirst({
    where: { ownerId: data.ownerId, title: data.title },
    include: { _count: { select: { steps: true, revisionRequests: true } } },
  });

  let commissionId: string;
  if (existing) {
    commissionId = existing.id;
    // Eski seed'den kalma ve henüz adımı olmayan kayıtları güncel alanlarla tamamla
    if (existing._count.steps === 0 && (data.steps?.length || data.progress > 0)) {
      await prisma.commission.update({
        where: { id: existing.id },
        data: {
          status: data.status,
          progress: data.progress,
          useChecklist: data.useChecklist,
          maxRevisions: data.maxRevisions,
          usedRevisions: data.usedRevisions,
          allowPaidRevisions: data.allowPaidRevisions,
          paidRevisionPrice: data.paidRevisionPrice ?? null,
          extraRevisionTotal: data.extraRevisionTotal ?? 0,
          deadline: data.deadline,
        },
      });
    }
  } else {
    const created = await prisma.commission.create({
      data: {
        title: data.title,
        clientName: data.clientName,
        clientContact: data.clientContact,
        category: data.category,
        price: data.price,
        currency: data.currency ?? "TRY",
        status: data.status,
        progress: data.progress,
        useChecklist: data.useChecklist,
        maxRevisions: data.maxRevisions,
        usedRevisions: data.usedRevisions,
        allowPaidRevisions: data.allowPaidRevisions,
        paidRevisionPrice: data.paidRevisionPrice ?? null,
        extraRevisionTotal: data.extraRevisionTotal ?? 0,
        deadline: data.deadline,
        referenceUrl: data.referenceUrl ?? null,
        notes: data.notes ?? null,
        ownerId: data.ownerId,
        clientId: data.clientId ?? null,
      },
      select: { id: true },
    });
    commissionId = created.id;
  }

  if (data.steps?.length && (!existing || existing._count.steps === 0)) {
    await prisma.commissionStep.createMany({
      data: data.steps.map((s, idx) => ({
        commissionId,
        title: s.title,
        weight: s.weight ?? 25,
        isDone: s.isDone,
        isRevision: s.isRevision ?? false,
        revisionNo: s.isRevision ? (s.revisionNo ?? 1) : null,
        order: idx,
      })),
    });
  }

  if (data.requests?.length && (!existing || existing._count.revisionRequests === 0)) {
    await prisma.revisionRequest.createMany({
      data: data.requests.map((r) => ({
        commissionId,
        note: r.note,
        isPaid: r.isPaid,
        extraPrice: r.extraPrice ?? null,
        status: r.status ?? "PENDING",
      })),
    });
  }
}

async function main() {
  const password = await bcrypt.hash("kroma123", 10);

  // Güvenli ve tekrar çalıştırılabilir kullanıcı upsert'leri (mevcut veriyi silmez).
  const [elif, deniz, mert, zeynep] = await Promise.all([
    prisma.user.upsert({
      where: { email: "elif@kroma.app" },
      update: {},
      create: {
        name: "Elif Aydın",
        username: "elifciz",
        email: "elif@kroma.app",
        password,
        bio: "Karakter tasarımı ve fantastik illüstrasyon. Komisyonlara açığım ✨",
        avatarUrl: "https://i.pravatar.cc/200?img=47",
      },
    }),
    prisma.user.upsert({
      where: { email: "deniz@kroma.app" },
      update: {},
      create: {
        name: "Deniz Kaya",
        username: "deniz",
        email: "deniz@kroma.app",
        password,
        bio: "Karakter referans sayfaları, konsept çizim ve Twitch görselleri 🎨",
        avatarUrl: "https://i.pravatar.cc/200?img=68",
      },
    }),
    prisma.user.upsert({
      where: { email: "mert@kroma.app" },
      update: {},
      create: {
        name: "Mert Kaya",
        username: "mertpixel",
        email: "mert@kroma.app",
        password,
        bio: "Piksel sanat ve oyun konsept çizimleri.",
        avatarUrl: "https://i.pravatar.cc/200?img=12",
      },
    }),
    prisma.user.upsert({
      where: { email: "zeynep@kroma.app" },
      update: {},
      create: {
        name: "Zeynep Arslan",
        username: "zeynepart",
        email: "zeynep@kroma.app",
        password,
        bio: "Suluboya hissiyatlı dijital manzaralar.",
        avatarUrl: "https://i.pravatar.cc/200?img=32",
      },
    }),
  ]);

  await prisma.follow.createMany({
    skipDuplicates: true,
    data: [
      { followerId: mert.id, followingId: elif.id },
      { followerId: zeynep.id, followingId: elif.id },
      { followerId: deniz.id, followingId: elif.id },
      { followerId: elif.id, followingId: deniz.id },
      { followerId: elif.id, followingId: mert.id },
      { followerId: elif.id, followingId: zeynep.id },
    ],
  });

  // Resmi challenge (yoksa oluştur)
  let challenge = await prisma.challenge.findFirst({
    where: { title: "Kroma Haftalık: Gece Yarısı Ormanı" },
    select: { id: true },
  });
  if (!challenge) {
    challenge = await prisma.challenge.create({
      data: {
        title: "Kroma Haftalık: Gece Yarısı Ormanı",
        description:
          "Bu hafta teması 'Gece Yarısı Ormanı'. Tekniği serbest; ışık ve atmosfer ön planda olsun!",
        isOfficial: true,
        endsAt: inDays(7),
        creatorId: elif.id,
      },
      select: { id: true },
    });
  }

  // Örnek çizimler (veritabanı boşsa ekle)
  if ((await prisma.artwork.count()) === 0) {
    const artworks = await Promise.all([
      prisma.artwork.create({
        data: {
          title: "Ay Işığında Cadı",
          description: "Gece ormanında dolaşan genç bir cadı.",
          imageUrl: img("kroma-witch"),
          category: "Tam Boy",
          authorId: elif.id,
          challengeId: challenge.id,
        },
      }),
      prisma.artwork.create({
        data: {
          title: "Neon Şehir 8-bit",
          description: "Yağmurlu siberpunk sokak, piksel sanat.",
          imageUrl: img("kroma-neon"),
          category: "Sketch",
          authorId: mert.id,
        },
      }),
      prisma.artwork.create({
        data: {
          title: "Sisli Orman",
          description: "Sabaha karşı sisli çam ormanı.",
          imageUrl: img("kroma-forest"),
          category: "Portre",
          authorId: zeynep.id,
          challengeId: challenge.id,
        },
      }),
      prisma.artwork.create({
        data: {
          title: "Ejderha Taslağı",
          description: "Konsept çalışması, ilk iterasyon.",
          imageUrl: img("kroma-dragon"),
          category: "Sketch",
          authorId: deniz.id,
        },
      }),
    ]);

    await prisma.comment.createMany({
      data: [
        { content: "Renk paleti çok güzel! 😍", authorId: mert.id, artworkId: artworks[0].id },
        { content: "Işık kullanımına bayıldım.", authorId: zeynep.id, artworkId: artworks[0].id },
        { content: "Piksel detayları efsane.", authorId: elif.id, artworkId: artworks[1].id },
        { content: "Atmosfer harika, sis çok doğal.", authorId: elif.id, artworkId: artworks[2].id },
      ],
    });
  }

  // Örnek anket (yoksa ekle)
  if ((await prisma.poll.count()) === 0) {
    const poll = await prisma.poll.create({
      data: {
        question: "Bir sonraki haftalık challenge teması ne olsun?",
        authorId: elif.id,
        options: {
          create: [
            { text: "Su Altı Şehri" },
            { text: "Uzay Kolonisi" },
            { text: "Steampunk Atölyesi" },
          ],
        },
      },
      include: { options: true },
    });

    await prisma.pollVote.createMany({
      skipDuplicates: true,
      data: [
        { userId: mert.id, optionId: poll.options[1].id },
        { userId: zeynep.id, optionId: poll.options[0].id },
        { userId: elif.id, optionId: poll.options[1].id },
        { userId: deniz.id, optionId: poll.options[1].id },
      ],
    });
  }

  // ==========================================================
  // ELİF ÇİZİYOR → DENİZ MÜŞTERİ (3 örnek)
  // ==========================================================
  await ensureCommission({
    title: "Twitch Emote Paketi (6 adet)",
    clientName: deniz.name,
    clientContact: `@${deniz.username}`,
    category: "Emote",
    price: 1500,
    status: "BOYAMA",
    progress: 50,
    useChecklist: true,
    maxRevisions: 3,
    usedRevisions: 0,
    allowPaidRevisions: true,
    paidRevisionPrice: 200,
    deadline: inDays(8),
    referenceUrl: img("ref-emote-6"),
    notes: "6 adet pastel chibi emote; şeffaf PNG (112x112, 56x56, 28x28) teslim.",
    ownerId: elif.id,
    clientId: deniz.id,
    steps: [
      { title: "Eskiz", weight: 25, isDone: true },
      { title: "Lineart", weight: 25, isDone: true },
      { title: "Boyama", weight: 30, isDone: false },
      { title: "Gölgelendirme", weight: 20, isDone: false },
    ],
  });

  await ensureCommission({
    title: "Oyun Karakteri Portresi",
    clientName: deniz.name,
    clientContact: `@${deniz.username}`,
    category: "Portre",
    price: 2200,
    status: "REVIZE",
    progress: 100,
    useChecklist: true,
    maxRevisions: 2,
    usedRevisions: 1,
    allowPaidRevisions: true,
    paidRevisionPrice: 300,
    deadline: inDays(5),
    referenceUrl: img("ref-game-portrait"),
    notes: "Ana çizim tamamlandı; ilk revize turu uygulanıyor.",
    ownerId: elif.id,
    clientId: deniz.id,
    steps: [
      { title: "Eskiz", weight: 25, isDone: true },
      { title: "Lineart", weight: 25, isDone: true },
      { title: "Boyama", weight: 30, isDone: true },
      { title: "Işık & Efekt", weight: 20, isDone: true },
      { title: "Pelerin koyulaşsın", isDone: true, isRevision: true, revisionNo: 1 },
      { title: "Göz parlaklığı", isDone: false, isRevision: true, revisionNo: 1 },
    ],
    requests: [
      {
        note: "Arka plan ışığı sıcak olsun",
        isPaid: false,
        status: "PENDING",
      },
    ],
  });

  await ensureCommission({
    title: "Kanal Banner Tasarımı",
    clientName: deniz.name,
    clientContact: `@${deniz.username}`,
    category: "İllüstrasyon",
    price: 1800,
    status: "REVIZE",
    progress: 92,
    useChecklist: false,
    maxRevisions: 2,
    usedRevisions: 2,
    allowPaidRevisions: true,
    paidRevisionPrice: 250,
    extraRevisionTotal: 250,
    deadline: inDays(2),
    referenceUrl: img("ref-banner"),
    notes: "Ücretli ek revize onaylandı, son renk dokunuşları yapılıyor.",
    ownerId: elif.id,
    clientId: deniz.id,
  });

  // ==========================================================
  // DENİZ ÇİZİYOR → ELİF MÜŞTERİ (3 örnek)
  // ==========================================================
  await ensureCommission({
    title: "Mini Chibi Sticker Seti",
    clientName: elif.name,
    clientContact: `@${elif.username}`,
    category: "Emote",
    price: 950,
    status: "TASLAK",
    progress: 20,
    useChecklist: true,
    maxRevisions: 3,
    usedRevisions: 0,
    allowPaidRevisions: false,
    deadline: inDays(10),
    referenceUrl: img("ref-chibi-sticker"),
    notes: "Telegram + Discord uyumlu 4 adet mini sticker.",
    ownerId: deniz.id,
    clientId: elif.id,
    steps: [
      { title: "Referans", weight: 20, isDone: true },
      { title: "Eskiz", weight: 30, isDone: false },
      { title: "Çizgi", weight: 25, isDone: false },
      { title: "Renk", weight: 25, isDone: false },
    ],
  });

  await ensureCommission({
    title: "Masaüstü Duvar Kağıdı",
    clientName: elif.name,
    clientContact: `@${elif.username}`,
    category: "İllüstrasyon",
    price: 2400,
    status: "BOYAMA",
    progress: 65,
    useChecklist: false,
    maxRevisions: 2,
    usedRevisions: 1,
    allowPaidRevisions: true,
    paidRevisionPrice: 350,
    deadline: inDays(4),
    referenceUrl: img("ref-wallpaper"),
    notes: "4K çözünürlük, gece gökyüzü ve yumuşak neon ışıklar.",
    ownerId: deniz.id,
    clientId: elif.id,
  });

  await ensureCommission({
    title: "Karakter Referans Sayfası",
    clientName: elif.name,
    clientContact: `@${elif.username}`,
    category: "Karakter Tasarımı",
    price: 2800,
    status: "REVIZE",
    progress: 100,
    useChecklist: true,
    maxRevisions: 2,
    usedRevisions: 2,
    allowPaidRevisions: false,
    deadline: inDays(1),
    referenceUrl: img("ref-char-sheet"),
    notes: "Ön-arka görünüm + renk paleti bitti; 2. revize turu devam ediyor.",
    ownerId: deniz.id,
    clientId: elif.id,
    steps: [
      { title: "Ön Görünüm", weight: 35, isDone: true },
      { title: "Arka Görünüm", weight: 35, isDone: true },
      { title: "Renk Paleti & Detaylar", weight: 30, isDone: true },
      { title: "Saç detayı", isDone: true, isRevision: true, revisionNo: 1 },
      { title: "Aksesuar büyüsün", isDone: false, isRevision: true, revisionNo: 2 },
    ],
  });

  // Örnek DM mesajları (mesaj tablosu boşsa ekle)
  if ((await prisma.message.count()) === 0) {
    await prisma.message.createMany({
      data: [
        { senderId: mert.id, receiverId: elif.id, content: "Selam Elif! Cadı çizimin müthiş olmuş 🔥", isRead: true, createdAt: agoMin(300) },
        { senderId: elif.id, receiverId: mert.id, content: "Teşekkürler Mert! Piksel şehrini de çok beğendim.", isRead: true, createdAt: agoMin(280) },
        { senderId: deniz.id, receiverId: elif.id, content: "Selam! Emote paketindeki renk paleti harika olmuş 💚", isRead: false, createdAt: agoMin(45) },
        { senderId: elif.id, receiverId: deniz.id, content: "Çok sevindim! Karakter referans sayfasındaki aksesuar revizesini bekliyorum.", isRead: true, createdAt: agoMin(30) },
        { senderId: zeynep.id, receiverId: elif.id, content: "Fırça paketini paylaşır mısın? Çok merak ettim.", isRead: false, createdAt: agoMin(25) },
      ],
    });
  }

  console.log("Seed tamamlandı.");
  console.log("Test hesapları (şifre: kroma123): elif@kroma.app | deniz@kroma.app");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
