export interface QuestionItem {
  id: string;
  originalNumber?: number;
  isCore: boolean;
  passageTitle?: string;
  passage?: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface MaterialSection {
  heading: string;
  summary: string;
  points: string[];
  examples: { en: string; id: string }[];
}

export interface ChapterVideoLesson {
  title: string;
  durationLabel: string;
  narrationScript: string;
  slides: {
    title: string;
    keyPoint: string;
    dialogue: string;
  }[];
  externalVideoUrl: string;
}

export interface ChapterBuilding {
  id: string;
  chapterNumber: number;
  title: string;
  subtitle: string;
  buildingName: string;
  accentColor: string;
  accentHex: number;
  position: [number, number, number];
  facingAngle: number;
  doorOffset: [number, number, number];
  trophyLabels: [string, string, string, string, string];
  materialSections: MaterialSection[];
  videoLesson: ChapterVideoLesson;
  reflectionPrompt: string;
  questions: QuestionItem[];
}

export const CHAPTER_BUILDINGS: ChapterBuilding[] = [
  {
    id: 'bab-1',
    chapterNumber: 1,
    title: 'Likes & Dislikes',
    subtitle: 'Bab 1 · Ekspresi Kesukaan & Ketidaksukaan (Soal 1–5)',
    buildingName: 'GEDUNG BAB 1: LIKES & DISLIKES',
    accentColor: '#0EA5E9',
    accentHex: 0x0ea5e9,
    position: [-26, 0, -18],
    facingAngle: Math.PI / 2,
    doorOffset: [8.5, 0, 0],
    trophyLabels: [
      'Buku Emas Mira',
      'Lencana Ekspresi',
      'Globe Bahasa',
      'Piala Present Tense',
      'Mahkota Bab 1',
    ],
    materialSections: [
      {
        heading: '1. Menyatakan Kesukaan (Expressing Likes)',
        summary:
          'Untuk menyatakan hal yang disukai dalam Bahasa Inggris, gunakan kata kerja like, love, atau enjoy. Perhatikan perubahan akhiran -s pada subjek tunggal (he, she, it, atau nama orang/hewan tunggal).',
        points: [
          'I / You / We / They + like / love / enjoy + Verb-ing atau Noun',
          'He / She / It / Mira + likes / loves / enjoys + Verb-ing atau Noun',
          'Gunakan "favorite" untuk benda yang paling disukai (contoh: Carrot is her favorite!).',
        ],
        examples: [
          {
            en: 'Mira likes to drink milk and eat fish.',
            id: 'Mira suka minum susu dan makan ikan.',
          },
          {
            en: 'He likes playing guitar every afternoon.',
            id: 'Dia (laki-laki) suka bermain gitar setiap sore.',
          },
        ],
      },
      {
        heading: '2. Menyatakan Ketidaksukaan (Expressing Dislikes)',
        summary:
          'Untuk menyatakan ketidaksukaan, gunakan bentuk negatif don’t like atau doesn’t like sebelum kata benda atau Verb-ing.',
        points: [
          'I / You / We / They + don’t like (do not like) + ...',
          'He / She / It + doesn’t like (does not like) + ...',
          'Hindari menambahkan "-ing" pada kata "like" (salah: "He is liking").',
        ],
        examples: [
          {
            en: 'I don’t like eating spicy food because it’s too hot.',
            id: 'Saya tidak suka makan makanan pedas karena terlalu pedas.',
          },
          {
            en: 'My brother doesn’t like drawing.',
            id: 'Saudara laki-laki saya tidak suka menggambar.',
          },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Pembahasan Bab 1: Cara Tepat Mengungkapkan Likes & Dislikes',
      durationLabel: '03:20',
      narrationScript:
        'Halo siswa hebat! Di Bab 1 ini kita belajar tentang Likes and Dislikes. Ingat aturan emasnya: jika subjeknya satu orang seperti He, She, Mira, atau Dani, tambahkan huruf S menjadi likes atau doesn’t like. Jika diikuti kata kerja, gunakan to verb-1 atau verb-ing seperti likes playing guitar!',
      slides: [
        {
          title: 'Subjek Jamak vs Tunggal',
          keyPoint: 'I/You/We/They → like / don’t like | He/She/It → likes / doesn’t like',
          dialogue: 'A: Do you like spicy food? — B: No, I don’t like eating spicy food.',
        },
        {
          title: 'Pola Verb + Verb-ing',
          keyPoint: 'Setelah like / love / enjoy, kata kerja berbentuk -ing atau to + V1',
          dialogue: 'Correct: He likes playing guitar. (Bukan: He is liking play guitar)',
        },
        {
          title: 'Memahami Bacaan Pendek',
          keyPoint: 'Baca detail tokoh (Mira si kucing, Pipi si kelinci) dengan teliti!',
          dialogue: 'Mira and Pipi like to sing together in Green Village.',
        },
      ],
      externalVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    },
    reflectionPrompt:
      'Tuliskan 2 hal yang kamu sukai (likes) dan 1 hal yang tidak kamu sukai (dislikes) dalam Bahasa Inggris beserta alasannya!',
    questions: [
      {
        id: 'b1-q1',
        originalNumber: 1,
        isCore: true,
        passageTitle: 'Mira and Pipi (for numbers 1 – 2)',
        passage:
          'Mira is a little cat. She lives in Green Village. She has a friend. Her name is Pipi. Pipi is a rabbit. Mira likes to drink milk and eat fish. Pipi likes to eat vegetables and carrot is her favorite! They like to sing together.',
        prompt: '1. Mira likes to ____',
        options: [
          'Eat carrots and fish',
          'Drink milk and eat fish',
          'Eat Pipi and fish',
          'Drink water and eat carrots',
        ],
        correctIndex: 1,
        explanation:
          'Pada teks tertulis jelas: "Mira likes to drink milk and eat fish." Jadi jawabannya B.',
      },
      {
        id: 'b1-q2',
        originalNumber: 2,
        isCore: true,
        passageTitle: 'Mira and Pipi (for numbers 1 – 2)',
        passage:
          'Mira is a little cat. She lives in Green Village. She has a friend. Her name is Pipi. Pipi is a rabbit. Mira likes to drink milk and eat fish. Pipi likes to eat vegetables and carrot is her favorite! They like to sing together.',
        prompt: '2. Mira and Pipi like to ____',
        options: [
          'Live in the village',
          'Eat carrots',
          'Drink milk',
          'Sing together',
        ],
        correctIndex: 3,
        explanation:
          'Kalimat terakhir teks menyatakan: "They like to sing together." Kata "They" merujuk pada Mira dan Pipi.',
      },
      {
        id: 'b1-q3',
        originalNumber: 3,
        isCore: true,
        prompt:
          '3. Hi, I’m Dani. I love drawing and riding a bike. I don’t like eating spicy food because it’s too hot. My brother likes cooking, but he doesn’t like drawing.\nWhat does Dani dislike?',
        options: [
          'Drawing',
          'Riding a bike',
          'Eating spicy food',
          'Cooking',
        ],
        correctIndex: 2,
        explanation:
          'Dani mengatakan "I don’t like eating spicy food because it’s too hot." Jadi yang tidak disukai Dani adalah Eating spicy food.',
      },
      {
        id: 'b1-q4',
        originalNumber: 4,
        isCore: true,
        prompt: '4. Which sentence is correct?',
        options: [
          'He is liking play guitar.',
          'He like is playing guitar.',
          'He likes playing guitar.',
          'He is likes playing guitar.',
        ],
        correctIndex: 2,
        explanation:
          'Untuk subjek tunggal "He" dalam Simple Present Tense, kata kerja "like" mendapat akhiran -s menjadi "likes", diikuti gerund "playing".',
      },
      {
        id: 'b1-q5',
        originalNumber: 5,
        isCore: true,
        prompt: '5. Which sentence shows dislike?',
        options: [
          'I love eating ice cream.',
          'I don’t like cold rain.',
          'I enjoy singing songs.',
          'I like visiting my grandma.',
        ],
        correctIndex: 1,
        explanation:
          '"I don’t like cold rain." menggunakan bentuk negatif "don’t like" yang menunjukkan ketidaksukaan.',
      },
      {
        id: 'b1-q6',
        isCore: false,
        prompt: 'Pengayaan 1: Pipi is a rabbit. What is Pipi’s favorite vegetable?',
        options: ['Spinach', 'Carrot', 'Fish', 'Milk'],
        correctIndex: 1,
        explanation:
          'Dalam bacaan Mira and Pipi: "Pipi likes to eat vegetables and carrot is her favorite!"',
      },
      {
        id: 'b1-q7',
        isCore: false,
        prompt: 'Pengayaan 2: Dani’s brother likes cooking, but he ____ drawing.',
        options: ['don’t like', 'doesn’t like', 'not likes', 'isn’t liking'],
        correctIndex: 1,
        explanation:
          'Subjek "he" menggunakan "doesn’t like" untuk kalimat negatif Simple Present.',
      },
      {
        id: 'b1-q8',
        isCore: false,
        prompt: 'Pengayaan 3: Complete the dialogue. A: "Do you enjoy swimming?" B: "Yes, I ____."',
        options: ['am', 'does', 'do', 'like'],
        correctIndex: 2,
        explanation: 'Pertanyaan dengan "Do you..." dijawab dengan "Yes, I do."',
      },
      {
        id: 'b1-q9',
        isCore: false,
        prompt: 'Pengayaan 4: Siti and Ayu ____ playing badminton together.',
        options: ['likes', 'like', 'liking', 'is like'],
        correctIndex: 1,
        explanation: 'Subjek jamak "Siti and Ayu" (they) menggunakan kata kerja dasar "like".',
      },
      {
        id: 'b1-q10',
        isCore: false,
        prompt: 'Pengayaan 5: Which expression means "sangat suka"?',
        options: ['I hate', 'I dislike', 'I really love', 'I don’t mind'],
        correctIndex: 2,
        explanation: '"I really love" menyatakan tingkat kesukaan yang tinggi.',
      },
    ],
  },
  {
    id: 'bab-2',
    chapterNumber: 2,
    title: 'Meals & Daily Food',
    subtitle: 'Bab 2 · Waktu Makan & Menu Sehari-hari (Soal 6–10)',
    buildingName: 'GEDUNG BAB 2: MEALS & DAILY FOOD',
    accentColor: '#10B981',
    accentHex: 0x10b981,
    position: [26, 0, -18],
    facingAngle: -Math.PI / 2,
    doorOffset: [-8.5, 0, 0],
    trophyLabels: [
      'Piring Sarapan',
      'Mangkuk Makan Siang',
      'Lampion Makan Malam',
      'Resep Keluarga',
      'Mahkota Bab 2',
    ],
    materialSections: [
      {
        heading: '1. Mengenal Waktu Makan (Types of Meals)',
        summary:
          'Dalam Bahasa Inggris, setiap waktu makan memiliki istilah khusus sesuai jamnya.',
        points: [
          'Breakfast: Makan pagi / sarapan (in the morning, sekitar pukul 06.00–09.00).',
          'Lunch: Makan siang (at noon / at twelve o’clock, sekitar pukul 12.00–13.00).',
          'Dinner: Makan malam (at night / in the evening, bersama keluarga).',
          'Snack: Camilan di sela-sela waktu makan utama.',
        ],
        examples: [
          {
            en: 'At twelve o’clock, we usually have lunch at school.',
            id: 'Pada pukul dua belas siang, kami biasanya makan siang di sekolah.',
          },
          {
            en: 'At night, my family eats rice and fish for dinner.',
            id: 'Pada malam hari, keluarga saya makan nasi dan ikan untuk makan malam.',
          },
        ],
      },
      {
        heading: '2. Pola Kalimat Bertanya Menu Makanan',
        summary:
          'Gunakan "have" atau "eat" dengan adverb of frequency seperti "usually" setelah subjek.',
        points: [
          'Pertanyaan: "What do you usually have for breakfast / lunch / dinner?"',
          'Jawaban: "I usually have bread, eggs, and milk."',
          'Hindari bentuk "I usually having" atau "I am usually have".',
        ],
        examples: [
          {
            en: 'I usually have porridge and tea in the morning.',
            id: 'Saya biasanya sarapan bubur dan teh di pagi hari.',
          },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Pembahasan Bab 2: Breakfast, Lunch & Dinner',
      durationLabel: '03:10',
      narrationScript:
        'Selamat datang di Gedung Bab 2! Kali ini kita belajar nama-nama waktu makan: Breakfast untuk sarapan pagi, Lunch untuk makan siang di pukul dua belas atau noon, dan Dinner untuk makan malam at night. Untuk menjawab pertanyaan kebiasaan makan, gunakan I usually have, tanpa tambahan ing!',
      slides: [
        {
          title: '3 Waktu Makan Utama',
          keyPoint: 'Morning → Breakfast | Noon (12:00) → Lunch | Night → Dinner',
          dialogue: 'At noon we eat rice, fried chicken, and vegetables for lunch.',
        },
        {
          title: 'Grammar: I usually have ...',
          keyPoint: 'Simple Present untuk kebiasaan: Subjek + usually + V1',
          dialogue: 'Q: What do you usually have for breakfast? — A: I usually have bread and milk.',
        },
        {
          title: 'Menemukan Informasi Spesifik',
          keyPoint: 'Cocokkan kata kunci waktu: morning, at school, at night, at home.',
          dialogue: 'Every Saturday they have lunch at grandmother’s house, and dinner at home.',
        },
      ],
      externalVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    },
    reflectionPrompt:
      'Ceritakan menu sarapan (breakfast), makan siang (lunch), dan makan malam (dinner) favoritmu dalam 3 kalimat Bahasa Inggris!',
    questions: [
      {
        id: 'b2-q6',
        originalNumber: 6,
        isCore: true,
        prompt: '6. At twelve o’clock, we usually have ____ at school.',
        options: ['Breakfast', 'Lunch', 'Homework', 'Eating lunch'],
        correctIndex: 1,
        explanation:
          'Pukul 12 siang adalah waktu makan siang. Setelah "have", langsung diikuti kata benda "lunch" (have lunch).',
      },
      {
        id: 'b2-q7',
        originalNumber: 7,
        isCore: true,
        prompt:
          '7. We usually eat rice, fried chicken, and vegetables at noon. This meal is called ____',
        options: ['Breakfast', 'Dinner', 'Lunch', 'Snack'],
        correctIndex: 2,
        explanation:
          'Makan yang dilakukan "at noon" (tengah hari/siang) disebut "Lunch".',
      },
      {
        id: 'b2-q8',
        originalNumber: 8,
        isCore: true,
        prompt:
          '8. Hello, I’m Budi. I eat porridge and drink tea in the morning. At school, I eat noodles and meatballs. At night, my family eats rice and fish together.\nWhat does Budi eat for dinner?',
        options: [
          'Porridge and tea',
          'Noodles and meatballs',
          'Rice and fish',
          'Rice and tea',
        ],
        correctIndex: 2,
        explanation:
          'Dinner adalah makan malam ("At night"). Pada teks tertulis: "At night, my family eats rice and fish together."',
      },
      {
        id: 'b2-q9',
        originalNumber: 9,
        isCore: true,
        prompt:
          '9. A: “What do you usually have for breakfast?”\nB: “____ bread, eggs, and milk.”',
        options: [
          'I usually have',
          'I usually having',
          'I usually eating',
          'I am usually have to eat',
        ],
        correctIndex: 0,
        explanation:
          'Kalimat kebiasaan Simple Present memakai subjek + usually + verb 1 ("I usually have").',
      },
      {
        id: 'b2-q10',
        originalNumber: 10,
        isCore: true,
        prompt:
          '10. Every Saturday, my family has lunch at my grandmother’s house. We eat chicken soup at noon. At night, we eat fried rice at home.\nWhere do they eat dinner?',
        options: [
          'At grandmother’s house',
          'At home',
          'At school',
          'At noon',
        ],
        correctIndex: 1,
        explanation:
          'Kalimat terakhir menyatakan "At night, we eat fried rice at home." Makan malam dilakukan di rumah (At home).',
      },
      {
        id: 'b2-q11',
        isCore: false,
        prompt: 'Pengayaan 1: What does Budi have for breakfast?',
        options: [
          'Noodles and meatballs',
          'Porridge and tea',
          'Fried rice',
          'Chicken soup',
        ],
        correctIndex: 1,
        explanation:
          'Dalam teks Budi: "I eat porridge and drink tea in the morning."',
      },
      {
        id: 'b2-q12',
        isCore: false,
        prompt: 'Pengayaan 2: Chicken soup and fried rice are examples of ____',
        options: ['Drinks', 'Food / Meals', 'Places', 'Time'],
        correctIndex: 1,
        explanation: 'Sup ayam dan nasi goreng adalah jenis makanan (Food / Meals).',
      },
      {
        id: 'b2-q13',
        isCore: false,
        prompt: 'Pengayaan 3: A light meal eaten between main meals is called a ____',
        options: ['Dinner', 'Breakfast', 'Snack', 'Lunch'],
        correctIndex: 2,
        explanation: 'Makanan ringan/camilan di antara makan utama disebut snack.',
      },
      {
        id: 'b2-q14',
        isCore: false,
        prompt: 'Pengayaan 4: My mother ____ dinner for our family at 7 p.m.',
        options: ['cook', 'cooks', 'cooking', 'is cook'],
        correctIndex: 1,
        explanation: 'Subjek tunggal "My mother" (she) menggunakan kata kerja berakhiran -s: "cooks".',
      },
      {
        id: 'b2-q15',
        isCore: false,
        prompt: 'Pengayaan 5: In Indonesian, "vegetables" means ____',
        options: ['Buah-buahan', 'Sayur-sayuran', 'Daging', 'Minuman'],
        correctIndex: 1,
        explanation: '"Vegetables" berarti sayur-sayuran.',
      },
    ],
  },
  {
    id: 'bab-3',
    chapterNumber: 3,
    title: 'Hobbies & Free Time',
    subtitle: 'Bab 3 · Hobi & Aktivitas Waktu Luang (Soal 11–15)',
    buildingName: 'GEDUNG BAB 3: HOBBIES & FREE TIME',
    accentColor: '#F59E0B',
    accentHex: 0xf59e0b,
    position: [-26, 0, -52],
    facingAngle: Math.PI / 2,
    doorOffset: [8.5, 0, 0],
    trophyLabels: [
      'Kamera Fotografi',
      'Buku Perpustakaan',
      'Gitar Emas',
      'Raket Bulutangkis',
      'Mahkota Bab 3',
    ],
    materialSections: [
      {
        heading: '1. Apa Itu Hobi? (What is a Hobby?)',
        summary:
          'Hobbies adalah kegiatan yang kita nikmati saat waktu luang (activities we enjoy doing in our free time).',
        points: [
          'Reading: Membaca buku (sering dilakukan di library / perpustakaan).',
          'Photography: Mengambil foto dengan kamera (taking pictures with a camera).',
          'Playing music: Bermain alat musik seperti piano dan gitar.',
          'Playing badminton: Bermain bulutangkis menggunakan raket (racket) dan kok (shuttlecock) melewati net.',
        ],
        examples: [
          {
            en: 'Tono likes taking pictures with his camera. His hobby is photography.',
            id: 'Tono suka memotret dengan kameranya. Hobinya adalah fotografi.',
          },
          {
            en: 'Wati brings a racket and a shuttlecock to play badminton.',
            id: 'Wati membawa raket dan kok untuk bermain bulutangkis.',
          },
        ],
      },
      {
        heading: '2. Membedakan Nama Olahraga & Perlengkapannya',
        summary:
          'Kenali alat olahraga untuk menebak jenis hobi pada soal bacaan:',
        points: [
          'Racket + Shuttlecock + Net = Playing badminton (Bulutangkis).',
          'Racket + Tennis ball = Playing tennis (Tenis).',
          'Bat + Ping-pong ball = Playing table tennis (Tenis meja).',
          'Volleyball + Net = Playing volleyball (Bola voli).',
        ],
        examples: [
          {
            en: 'Rudi likes playing the piano and the guitar. His hobby is playing music.',
            id: 'Rudi suka bermain piano dan gitar. Hobinya adalah bermain musik.',
          },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Pembahasan Bab 3: Kosakata Hobi & Perlengkapannya',
      durationLabel: '03:05',
      narrationScript:
        'Halo petualang kota 3D! Di Gedung Bab 3 kita membahas Hobbies and Free Time. Hobi adalah aktivitas menyenangkan di waktu luang. Perhatikan kata kunci pada soal: kamera berarti photography, perpustakaan dan buku cerita berarti reading, piano dan gitar berarti playing music, sedangkan raket dan shuttlecock berarti playing badminton!',
      slides: [
        {
          title: 'Definisi Hobbies',
          keyPoint: 'Activities we enjoy doing in our free time = Hobbies (bukan homework/chores)',
          dialogue: 'A: What do you do in your free time? — B: I read story books!',
        },
        {
          title: 'Kata Kunci Hobi Seni & Literasi',
          keyPoint: 'Camera → Photography | Story books in library → Reading | Piano & guitar → Playing music',
          dialogue: 'Sari goes to the library every Friday afternoon to read story books.',
        },
        {
          title: 'Kata Kunci Olahraga Bulutangkis',
          keyPoint: 'Racket + Shuttlecock + Net = Playing badminton!',
          dialogue: 'Wati and her friends hit the shuttlecock over the net.',
        },
      ],
      externalVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    },
    reflectionPrompt:
      'Apa hobimu di waktu luang (free time), alat apa yang kamu gunakan, dan kapan kamu biasa melakukannya? Jawab dalam Bahasa Inggris!',
    questions: [
      {
        id: 'b3-q11',
        originalNumber: 11,
        isCore: true,
        prompt: '11. Activities we enjoy doing in our free time are called ____',
        options: ['Homework', 'Hobbies', 'Lessons', 'Chores'],
        correctIndex: 1,
        explanation:
          'Kegiatan yang dinikmati di waktu luang disebut "Hobbies" (Hobi), bukan PR (homework) atau pekerjaan rumah tangga (chores).',
      },
      {
        id: 'b3-q12',
        originalNumber: 12,
        isCore: true,
        prompt: '12. Tono likes taking pictures with his camera. His hobby is ____',
        options: ['Painting', 'Camera', 'Photography', 'Taking cameras'],
        correctIndex: 2,
        explanation:
          'Hobi memotret menggunakan kamera dalam Bahasa Inggris disebut "Photography".',
      },
      {
        id: 'b3-q13',
        originalNumber: 13,
        isCore: true,
        prompt:
          '13. My name is Sari. I like to read story books in the library. Every Friday afternoon, I go there with my friends.\nWhat is Sari’s hobby?',
        options: [
          'Reading',
          'Writing stories',
          'Selling books',
          'Cleaning the library',
        ],
        correctIndex: 0,
        explanation:
          'Sari suka membaca buku cerita ("like to read story books"), jadi hobinya adalah "Reading".',
      },
      {
        id: 'b3-q14',
        originalNumber: 14,
        isCore: true,
        prompt:
          '14. Rudi likes playing the piano and the guitar every evening. His hobby is …',
        options: ['Painting', 'Cooking', 'Dancing', 'Playing music'],
        correctIndex: 3,
        explanation:
          'Piano dan gitar adalah alat musik, jadi hobi Rudi adalah "Playing music".',
      },
      {
        id: 'b3-q15',
        originalNumber: 15,
        isCore: true,
        prompt:
          '15. Wati always brings a racket and a shuttlecock to the field. After school, she plays with her friends. They hit the shuttlecock over the net.\nWhat hobby does Wati have?',
        options: [
          'Playing tennis',
          'Playing badminton',
          'Playing volleyball',
          'Playing table tennis',
        ],
        correctIndex: 1,
        explanation:
          'Shuttlecock (kok) dan raket dimainkan dalam olahraga bulutangkis ("Playing badminton").',
      },
      {
        id: 'b3-q16',
        isCore: false,
        prompt: 'Pengayaan 1: When does Sari go to the library?',
        options: [
          'Every Monday morning',
          'Every Friday afternoon',
          'Every Sunday evening',
          'Every Saturday night',
        ],
        correctIndex: 1,
        explanation: 'Di teks tertulis: "Every Friday afternoon, I go there with my friends."',
      },
      {
        id: 'b3-q17',
        isCore: false,
        prompt: 'Pengayaan 2: Bima likes mixing ingredients in the kitchen to make cakes. His hobby is ____',
        options: ['Gardening', 'Cycling', 'Baking / Cooking', 'Swimming'],
        correctIndex: 2,
        explanation: 'Membuat kue di dapur adalah hobi Baking / Cooking.',
      },
      {
        id: 'b3-q18',
        isCore: false,
        prompt: 'Pengayaan 3: "Chores" in Indonesian means ____',
        options: [
          'Pekerjaan rumah tangga harian',
          'Hobi olahraga',
          'Liburan sekolah',
          'Permainan video',
        ],
        correctIndex: 0,
        explanation: '"Chores" adalah tugas rumah tangga rutin seperti menyapu atau mencuci piring.',
      },
      {
        id: 'b3-q19',
        isCore: false,
        prompt: 'Pengayaan 4: A person who loves planting flowers and watering plants likes ____',
        options: ['Fishing', 'Gardening', 'Hiking', 'Singing'],
        correctIndex: 1,
        explanation: 'Menanam bunga dan merawat tanaman adalah hobi berkebun (Gardening).',
      },
      {
        id: 'b3-q20',
        isCore: false,
        prompt: 'Pengayaan 5: My brother needs a bicycle and a helmet for his hobby. His hobby is ____',
        options: ['Cycling', 'Painting', 'Photography', 'Swimming'],
        correctIndex: 0,
        explanation: 'Sepeda (bicycle) dan helm digunakan untuk bersepeda (Cycling).',
      },
    ],
  },
  {
    id: 'bab-4',
    chapterNumber: 4,
    title: 'Days & Daily Routines',
    subtitle: 'Bab 4 · Nama Hari & Kegiatan Harian (Soal 16–20)',
    buildingName: 'GEDUNG BAB 4: DAYS & DAILY ROUTINES',
    accentColor: '#8B5CF6',
    accentHex: 0x8b5cf6,
    position: [26, 0, -52],
    facingAngle: -Math.PI / 2,
    doorOffset: [-8.5, 0, 0],
    trophyLabels: [
      'Kalender Emas',
      'Jam Meja Lina',
      'Keranjang Buah',
      'Kompas Hari',
      'Mahkota Bab 4',
    ],
    materialSections: [
      {
        heading: '1. Urutan Hari dalam Seminggu (Days of the Week)',
        summary:
          'Menghafal urutan hari sangat penting untuk soal logika "before" (sebelum), "after" (sesudah), "tomorrow" (besok), dan "the day after tomorrow" (lusa).',
        points: [
          'Urutan: Monday (Senin) → Tuesday (Selasa) → Wednesday (Rabu) → Thursday (Kamis) → Friday (Jumat) → Saturday (Sabtu) → Sunday (Minggu).',
          'Today = Hari ini | Tomorrow = Besok (+1 hari) | Yesterday = Kemarin (-1 hari).',
          'The day after tomorrow = Lusa (+2 hari dari hari ini).',
          'Before = Sebelum (mundur) | After = Sesudah (maju).',
        ],
        examples: [
          {
            en: 'Today is Wednesday. The day after tomorrow is Friday.',
            id: 'Hari ini hari Rabu. Lusa adalah hari Jumat.',
          },
          {
            en: 'Four days before Thursday (tomorrow) is Sunday.',
            id: 'Empat hari sebelum besok (Kamis) adalah hari Minggu.',
          },
        ],
      },
      {
        heading: '2. Strategi Menghitung Soal Logika Hari',
        summary:
          'Ubah soal kalimat menjadi langkah hitung maju (+) atau mundur (-) dari kata kunci "Today":',
        points: [
          'Contoh Soal 17: Today = Wednesday → Tomorrow = Thursday. Four days before Thursday: Kamis - 1 = Rabu, -2 = Selasa, -3 = Senin, -4 = Minggu (Sunday)!',
          'Contoh Soal 20: Today = Monday → Tomorrow (swimming) = Tuesday. Three days after Tuesday: +1 Rabu, +2 Kamis, +3 Jumat (Friday)!',
        ],
        examples: [
          {
            en: 'Which day comes before Friday? Thursday.',
            id: 'Hari apa yang datang sebelum Jumat? Kamis.',
          },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Pembahasan Bab 4: Trik Cepat Menghitung Hari (Before & After)',
      durationLabel: '03:45',
      narrationScript:
        'Ayo taklukkan soal logika hari di Bab 4! Kuncinya selalu mulai dari kata Today. Jika Today adalah Wednesday, maka Tomorrow adalah Thursday, dan the day after tomorrow adalah Friday. Untuk soal four days before tomorrow, hitung tomorrow dulu yaitu Thursday, lalu mundur empat langkah: Rabu, Selasa, Senin, Minggu — Sunday!',
      slides: [
        {
          title: 'Roda 7 Hari',
          keyPoint: 'Mon → Tue → Wed → Thu → Fri → Sat → Sun (berputar kembali ke Mon)',
          dialogue: 'Before = Mundur (-) | After = Maju (+)',
        },
        {
          title: 'Bedah Soal Nomor 17',
          keyPoint: 'Today = Wednesday → Tomorrow = Thursday → 4 hari sebelumnya = Sunday!',
          dialogue: 'Thu (-1 Wed, -2 Tue, -3 Mon, -4 Sun) = Sunday.',
        },
        {
          title: 'Bedah Soal Nomor 20',
          keyPoint: 'Today = Monday → Swimming (Tomorrow) = Tuesday → +3 hari = Friday!',
          dialogue: 'Tue (+1 Wed, +2 Thu, +3 Fri) = Friday.',
        },
      ],
      externalVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    },
    reflectionPrompt:
      'Tuliskan rutinitas pagimu dari bangun tidur hingga berangkat ke sekolah dengan menyertakan jam (contoh: at 05.30 a.m.)!',
    questions: [
      {
        id: 'b4-q16',
        originalNumber: 16,
        isCore: true,
        passageTitle: 'Lina’s Wednesday Routine (for numbers 16 – 17)',
        passage:
          'Today is Wednesday. Lina wakes up at 05.30 a.m. Then she folds her blanket. At 07.00 a.m., she takes a bath, then she has breakfast. She goes to the market with her father at 08.30 a.m. There they buy some fruits and vegetables.',
        prompt:
          '16. Y : What day is the day after tomorrow?\nZ : The day after tomorrow is _____',
        options: ['Thursday', 'Friday', 'Saturday', 'Monday'],
        correctIndex: 1,
        explanation:
          'Teks menyebutkan "Today is Wednesday" (Rabu). Besok adalah Kamis (Thursday), dan lusa (the day after tomorrow) adalah Jumat (Friday).',
      },
      {
        id: 'b4-q17',
        originalNumber: 17,
        isCore: true,
        passageTitle: 'Lina’s Wednesday Routine (for numbers 16 – 17)',
        passage:
          'Today is Wednesday. Lina wakes up at 05.30 a.m. Then she folds her blanket. At 07.00 a.m., she takes a bath, then she has breakfast. She goes to the market with her father at 08.30 a.m. There they buy some fruits and vegetables.',
        prompt: '17. What day was it four days before tomorrow?',
        options: ['Monday', 'Tuesday', 'Sunday', 'Saturday'],
        correctIndex: 2,
        explanation:
          'Today = Wednesday, maka Tomorrow = Thursday. Empat hari sebelum Thursday adalah: 1=Wednesday, 2=Tuesday, 3=Monday, 4=Sunday.',
      },
      {
        id: 'b4-q18',
        originalNumber: 18,
        isCore: true,
        prompt: '18. Which day comes before Friday?',
        options: ['Saturday', 'Sunday', 'Thursday', 'Monday'],
        correctIndex: 2,
        explanation: 'Hari yang datang tepat sebelum Jumat (Friday) adalah Kamis (Thursday).',
      },
      {
        id: 'b4-q19',
        originalNumber: 19,
        isCore: true,
        prompt: '19. Two days after Thursday is _____',
        options: ['Friday', 'Saturday', 'Sunday', 'Monday'],
        correctIndex: 1,
        explanation: 'Dua hari setelah Kamis (Thursday): +1 Friday, +2 Saturday.',
      },
      {
        id: 'b4-q20',
        originalNumber: 20,
        isCore: true,
        prompt:
          '20. Today is Monday. Tomorrow we will go swimming.\nWhat day is three days after swimming?',
        options: ['Thursday', 'Friday', 'Saturday', 'Sunday'],
        correctIndex: 1,
        explanation:
          'Today = Monday, berarti swimming (tomorrow) = Tuesday. Tiga hari setelah Tuesday adalah: +1 Wednesday, +2 Thursday, +3 Friday.',
      },
      {
        id: 'b4-q21',
        isCore: false,
        prompt: 'Pengayaan 1: Based on Lina’s text, what does she do right after waking up at 05.30 a.m.?',
        options: [
          'She takes a bath',
          'She folds her blanket',
          'She goes to the market',
          'She has breakfast',
        ],
        correctIndex: 1,
        explanation: 'Teks menyatakan: "Lina wakes up at 05.30 a.m. Then she folds her blanket."',
      },
      {
        id: 'b4-q22',
        isCore: false,
        prompt: 'Pengayaan 2: What time does Lina go to the market with her father?',
        options: ['05.30 a.m.', '07.00 a.m.', '08.30 a.m.', '09.00 a.m.'],
        correctIndex: 2,
        explanation: 'Teks menyatakan: "She goes to the market with her father at 08.30 a.m."',
      },
      {
        id: 'b4-q23',
        isCore: false,
        prompt: 'Pengayaan 3: If yesterday was Sunday, today is ____',
        options: ['Saturday', 'Monday', 'Tuesday', 'Friday'],
        correctIndex: 1,
        explanation: 'Jika kemarin hari Minggu (Sunday), maka hari ini adalah Senin (Monday).',
      },
      {
        id: 'b4-q24',
        isCore: false,
        prompt: 'Pengayaan 4: The weekend usually consists of ____',
        options: [
          'Monday and Tuesday',
          'Wednesday and Thursday',
          'Saturday and Sunday',
          'Friday and Monday',
        ],
        correctIndex: 2,
        explanation: 'Akhir pekan (weekend) adalah hari Sabtu dan Minggu (Saturday and Sunday).',
      },
      {
        id: 'b4-q25',
        isCore: false,
        prompt: 'Pengayaan 5: Three days before Tuesday is ____',
        options: ['Sunday', 'Saturday', 'Friday', 'Monday'],
        correctIndex: 1,
        explanation: 'Tiga hari sebelum Selasa: -1 Senin, -2 Minggu, -3 Sabtu (Saturday).',
      },
    ],
  },
  {
    id: 'bab-5',
    chapterNumber: 5,
    title: 'Prepositions of Time & Place',
    subtitle: 'Bab 5 · Kata Depan Waktu & Tempat (Soal 21–25)',
    buildingName: 'GEDUNG BAB 5: PREPOSITIONS',
    accentColor: '#EC4899',
    accentHex: 0xec4899,
    position: [-26, 0, -86],
    facingAngle: Math.PI / 2,
    doorOffset: [8.5, 0, 0],
    trophyLabels: [
      'Lampu Gantung 3D',
      'Kunci Tanggal',
      'Patung Kucing Pagar',
      'Tiket Emas',
      'Mahkota Bab 5',
    ],
    materialSections: [
      {
        heading: '1. Prepositions of Time (In, On, At)',
        summary:
          'Gunakan segitiga waktu IN – ON – AT agar tidak pernah tertukar:',
        points: [
          'IN → Bulan, Tahun, Musim, Abad (contoh: in June, in 2026, in the morning).',
          'ON → Hari dan Tanggal Lengkap (contoh: on Monday, on the twelfth of June).',
          'AT → Jam spesifik (contoh: at 07.00 a.m., at noon, at night).',
        ],
        examples: [
          {
            en: 'Dika’s birthday party is on the twelfth of June.',
            id: 'Pesta ulang tahun Dika adalah pada tanggal dua belas Juni.',
          },
        ],
      },
      {
        heading: '2. Prepositions of Place & Collocation (Along, Above, At, In)',
        summary:
          'Preposisi tempat menunjukkan posisi atau arah suatu benda/makhluk secara tepat:',
        points: [
          'ALONG: Di sepanjang jalur/garis seperti pagar, jalan, sungai (walks along the fence).',
          'ABOVE: Di atas tanpa menyentuh permukaan (The lamp is hanging above the table).',
          'IN: Di dalam ruang atau genggaman (holding a ticket in her hand).',
          'GOOD AT: Pasangan kata tetap (collocation) untuk keahlian → good at drawing / English.',
        ],
        examples: [
          {
            en: 'The cat walks along the fence every morning.',
            id: 'Kucing itu berjalan di sepanjang pagar setiap pagi.',
          },
          {
            en: 'Joko is very good at drawing.',
            id: 'Joko sangat pandai menggambar.',
          },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Pembahasan Bab 5: Rahasia In, On, At, Along & Above',
      durationLabel: '03:30',
      narrationScript:
        'Selamat datang di Gedung Bab 5! Mari kuasai Prepositions. Pertama, untuk tanggal seperti the twelfth of June, selalu gunakan ON. Kedua, berjalan menyusuri pagar memakai ALONG the fence. Ketiga, lampu yang menggantung tidak menyentuh meja memakai ABOVE the table. Keempat, pandai dalam sesuatu selalu memakai GOOD AT, dan memegang sesuatu di telapak tangan memakai IN her hand!',
      slides: [
        {
          title: 'Tanggal Spesifik = ON',
          keyPoint: 'Bulan saja = IN June | Tanggal = ON the twelfth of June',
          dialogue: 'Dika’s birthday party is on the twelfth of June.',
        },
        {
          title: 'Posisi Benda: Along, Above, In',
          keyPoint: 'Along = sepanjang garis | Above = di atas menggantung | In = di dalam genggaman',
          dialogue: 'The lamp is hanging above the table. She holds a ticket in her hand.',
        },
        {
          title: 'Pasangan Kata (Collocation)',
          keyPoint: 'good + at + noun / verb-ing (bukan good in atau good on)',
          dialogue: 'Joko is very good at drawing!',
        },
      ],
      externalVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    },
    reflectionPrompt:
      'Buatlah 3 kalimat Bahasa Inggris tentang posisimu di kelas atau di rumah menggunakan preposisi ON, ABOVE, dan IN!',
    questions: [
      {
        id: 'b5-q21',
        originalNumber: 21,
        isCore: true,
        prompt: '21. Dika’s birthday party is ______ the twelfth of June.',
        options: ['In', 'On', 'At', 'Is'],
        correctIndex: 1,
        explanation:
          'Untuk tanggal lengkap ("the twelfth of June" / 12 Juni), preposisi yang tepat adalah "On".',
      },
      {
        id: 'b5-q22',
        originalNumber: 22,
        isCore: true,
        prompt: '22. The cat walks ______ the fence every morning.',
        options: ['In', 'Along', 'At', 'Into'],
        correctIndex: 1,
        explanation:
          '"Along" berarti di sepanjang garis (pagar/jalan/sungai): berjalan di sepanjang pagar.',
      },
      {
        id: 'b5-q23',
        originalNumber: 23,
        isCore: true,
        prompt: '23. The lamp is hanging _____ the table.',
        options: ['On', 'In', 'Above', 'At'],
        correctIndex: 2,
        explanation:
          'Lampu yang menggantung ("hanging") berada di atas meja tanpa menempel, sehingga menggunakan "Above" (bukan "On").',
      },
      {
        id: 'b5-q24',
        originalNumber: 24,
        isCore: true,
        prompt: '24. Joko is very good ______ drawing.',
        options: ['In', 'On', 'At', 'Over'],
        correctIndex: 2,
        explanation:
          'Pasangan kata baku untuk menyatakan pandai dalam suatu bidang adalah "good at".',
      },
      {
        id: 'b5-q25',
        originalNumber: 25,
        isCore: true,
        prompt: '25. The girl is holding a ticket ______ her hand.',
        options: ['At', 'On', 'Into', 'In'],
        correctIndex: 3,
        explanation:
          'Tiket yang digenggam di dalam tangan menggunakan preposisi "In" ("in her hand").',
      },
      {
        id: 'b5-q26',
        isCore: false,
        prompt: 'Pengayaan 1: Our school independence ceremony is ____ August.',
        options: ['On', 'In', 'At', 'Above'],
        correctIndex: 1,
        explanation: 'Jika hanya menyebut nama bulan tanpa tanggal, gunakan "In" (in August).',
      },
      {
        id: 'b5-q27',
        isCore: false,
        prompt: 'Pengayaan 2: The English class starts ____ 07.30 a.m.',
        options: ['In', 'On', 'At', 'Along'],
        correctIndex: 2,
        explanation: 'Untuk jam spesifik, gunakan preposisi "At".',
      },
      {
        id: 'b5-q28',
        isCore: false,
        prompt: 'Pengayaan 3: The book is lying flat ____ the desk.',
        options: ['On', 'Above', 'Into', 'Along'],
        correctIndex: 0,
        explanation: 'Buku menempel di atas permukaan meja, jadi gunakan "On".',
      },
      {
        id: 'b5-q29',
        isCore: false,
        prompt: 'Pengayaan 4: We will meet ____ Monday morning.',
        options: ['At', 'In', 'On', 'Over'],
        correctIndex: 2,
        explanation: 'Meskipun ada "morning", jika diawali nama hari (Monday), gunakan "On".',
      },
      {
        id: 'b5-q30',
        isCore: false,
        prompt: 'Pengayaan 5: The students are sitting ____ the classroom.',
        options: ['In', 'Above', 'Along', 'On'],
        correctIndex: 0,
        explanation: 'Berada di dalam ruangan menggunakan "In" (in the classroom).',
      },
    ],
  },
];

export const ARENA_VERSUS_CONFIG = {
  id: 'arena-versus',
  title: 'Arena Versus 1v1',
  buildingName: 'ARENA VERSUS 1v1 (PvP & BOT)',
  position: [0, 0, -124] as [number, number, number],
  facingAngle: 0,
  doorOffset: [0, 0, 12] as [number, number, number],
};
