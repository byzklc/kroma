import { PrismaClient, CommissionStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const day = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * day);
const agoMin = (n: number) => new Date(Date.now() - n * 60 * 1000);
const img = (seed: string) => `https://picsum.photos/seed/${seed}/800/1000`;

async function main() {
  // Temizle (bağımlılık sırasına göre)
  await prisma.pollVote.deleteMany();
  await prisma.pollOption.deleteMany();
  await prisma.poll.deleteMany();
  await prisma.message.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.artwork.deleteMany();
  await prisma.challenge.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.commission.deleteMany();
  await prisma.user.deleteMany();

  const password = await bcrypt.hash("kroma123", 10);

  const [elif, mert, zeynep] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Elif Aydın",
        username: "elifciz",
        email: "elif@kroma.app",
        password,
        bio: "Karakter tasarımı ve fantastik illüstrasyon. Komisyonlara açığım ✨",
        avatarUrl: "https://i.pravatar.cc/200?img=47",
      },
    }),
    prisma.user.create({
      data: {
        name: "Mert Kaya",
        username: "mertpixel",
        email: "mert@kroma.app",
        password,
        bio: "Piksel sanat ve oyun konsept çizimleri.",
        avatarUrl: "https://i.pravatar.cc/200?img=12",
      },
    }),
    prisma.user.create({
      data: {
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
    data: [
      { followerId: mert.id, followingId: elif.id },
      { followerId: zeynep.id, followingId: elif.id },
      { followerId: elif.id, followingId: mert.id },
      { followerId: elif.id, followingId: zeynep.id },
    ],
  });

  const challenge = await prisma.challenge.create({
    data: {
      title: "Kroma Haftalık: Gece Yarısı Ormanı",
      description:
        "Bu hafta teması 'Gece Yarısı Ormanı'. Tekniği serbest; ışık ve atmosfer ön planda olsun!",
      isOfficial: true,
      endsAt: inDays(7),
      creatorId: elif.id,
    },
  });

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
        authorId: mert.id,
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
    data: [
      { userId: mert.id, optionId: poll.options[1].id },
      { userId: zeynep.id, optionId: poll.options[0].id },
      { userId: elif.id, optionId: poll.options[1].id },
    ],
  });

  const commission = (
    title: string,
    clientName: string,
    clientContact: string,
    category: string,
    price: number,
    status: CommissionStatus,
    deadlineDays: number | null,
    notes: string,
    referenceUrl?: string,
  ) => ({
    title,
    clientName,
    clientContact,
    category,
    price,
    currency: "TRY",
    status,
    deadline: deadlineDays === null ? null : inDays(deadlineDays),
    referenceUrl: referenceUrl ?? null,
    notes,
    ownerId: elif.id,
  });

  await prisma.commission.createMany({
    data: [
      commission("D&D Karakter Portresi", "Can Yıldız", "@canyildiz", "Karakter Tasarımı", 1200, "TASLAK", 14, "Elf okçu, yeşil pelerin. Kaba eskiz onayı bekleniyor.", img("ref-dnd")),
      commission("Twitch Emote Seti (5 adet)", "Selin Demir", "selin@mail.com", "Emote", 900, "BOYAMA", 6, "Pastel renkler, chibi stil."),
      commission("Kitap Kapağı İllüstrasyonu", "Burak Şen", "@buraksen", "İllüstrasyon", 3500, "REVIZE", 3, "Müşteri gökyüzü renginin daha sıcak olmasını istedi.", img("ref-book")),
      commission("Evcil Hayvan Portresi", "Aylin Koç", "aylin@mail.com", "Portre", 750, "TESLIM", null, "Teslim edildi, ödeme alındı."),
      commission("Oyun Logosu", "Pixel Studio", "hello@pixelstudio.dev", "Logo", 2200, "BOYAMA", 10, "Vektörel teslim gerekli (SVG + PNG)."),
    ],
  });

  await prisma.message.createMany({
    data: [
      { senderId: mert.id, receiverId: elif.id, content: "Selam Elif! Cadı çizimin müthiş olmuş 🔥", isRead: true, createdAt: agoMin(300) },
      { senderId: elif.id, receiverId: mert.id, content: "Teşekkürler Mert! Piksel şehrini de çok beğendim.", isRead: true, createdAt: agoMin(280) },
      { senderId: mert.id, receiverId: elif.id, content: "Haftalık challenge'a sen de katılıyorsun değil mi?", isRead: false, createdAt: agoMin(60) },
      { senderId: zeynep.id, receiverId: elif.id, content: "Fırça paketini paylaşır mısın? Çok merak ettim.", isRead: false, createdAt: agoMin(25) },
      { senderId: elif.id, receiverId: zeynep.id, content: "Tabii, akşam linkini atarım 💚", isRead: true, createdAt: agoMin(10) },
    ],
  });

  console.log("Seed tamamlandı. Giriş: elif@kroma.app / kroma123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
