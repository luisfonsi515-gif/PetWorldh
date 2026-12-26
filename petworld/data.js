const PRODUCT_CATEGORIES = [
  "Semua",
  "Makanan Hewan",
  "Pasir & Kebersihan",
  "Perawatan & Grooming",
  "Vitamin & Obat",
  "Aksesoris & Mainan",
  "Kandang & Perlengkapan"
];

const INITIAL_PRODUCTS = [
  {
    sku: "PRD-001",
    name: "Royal Canin Hair & Skin Care Adult 2kg",
    category: "Makanan Hewan",
    animal: "Kucing",
    weight: "2 kg",
    price: 295000,
    stock: 18,
    image: "https://juandapetshop.com/assets/img/products/royal-canin-hair-skin-care-2kg-dry-makanan-kucing-dewasa-feline-care-nutrition-1.webp",
    desc: "Formula nutrisi seimbang dengan omega-3 dan omega-6 untuk menjaga kesehatan kulit dan kilau bulu kucing dewasa."
  },
  {
    sku: "PRD-002",
    name: "Whiskas Ocean Fish Adult 1.2kg",
    category: "Makanan Hewan",
    animal: "Kucing",
    weight: "1.2 kg",
    price: 82000,
    stock: 14,
    image: "https://zigly.com/cdn/shop/files/OTRFO1429_a00c4403-f9af-44af-a929-e8c73e0e98b5.jpg?format=webp&v=1790163246&width=550",
    desc: "Makanan kering rasa ikan laut dengan tekstur renyah yang membantu menjaga kesehatan gigi dan pencernaan."
  },
  {
    sku: "PRD-003",
    name: "Pedigree Adult Chicken & Vegetables 1.5kg",
    category: "Makanan Hewan",
    animal: "Anjing",
    weight: "1.5 kg",
    price: 95000,
    stock: 32,
    image: "https://www.petexpress.com.ph/cdn/shop/files/101921_2_800x.jpg?v=1776143704",
    desc: "Pakan harian lengkap dengan protein ayam, sayuran, kalsium, dan fosfor untuk tulang serta energi anjing."
  },
  {
    sku: "PRD-004",
    name: "Me-O Creamy Treats Salmon Pack (12x15g)",
    category: "Makanan Hewan",
    animal: "Kucing",
    weight: "180 g",
    price: 58000,
    stock: 11,
    image: "https://image.astronauts.cloud/product-images/2026/7/MeOCreamyTreatsSalmo_e2065cf3-9eef-4693-be7f-0d84e524b291_900x900.png",
    desc: "Camilan lembut rasa salmon favorit kucing dengan tambahan taurin dan zinc untuk daya tahan tubuh."
  },
  {
    sku: "PRD-005",
    name: "Pasir Gumpal Bentonite Lavender 10L",
    category: "Pasir & Kebersihan",
    animal: "Kucing",
    weight: "8 kg",
    price: 68000,
    stock: 25,
    image: "https://www.petrepublicindonesia.com/cdn/shop/files/neoclean-pasir-kucing-bentonite-cat-litter-lavender-10l-no-type-tidak-ada-merek-default-title-676759_850x.jpg?v=1782601402",
    desc: "Daya gumpal cepat, minim debu, dan mengunci bau tidak sedap lebih lama dengan aroma lavender lembut."
  },
  {
    sku: "PRD-006",
    name: "Underpad Training Pad (50 pcs)",
    category: "Pasir & Kebersihan",
    animal: "Kucing & Anjing",
    weight: "1.4 kg",
    price: 75000,
    stock: 19,
    image: "https://sispet.id/wp-content/uploads/2022/10/mpets-basic-training-pads.jpg",
    desc: "Alas serap 5 lapis anti bocor ukuran 60x60 cm untuk pelatihan toilet, alas kandang, maupun perjalanan."
  },
  {
    sku: "PRD-007",
    name: "Shampoo Anti Kutu & Jamur Herbal 250ml",
    category: "Perawatan & Grooming",
    animal: "Anjing",
    weight: "250 ml",
    price: 62000,
    stock: 16,
    image: "https://makassarhobi.com/wp-content/uploads/2020/04/UPHvYdDxFr7rDaOGZ4yMPUiu.jpg",
    desc: "Sampo ekstrak tea tree dan lidah buaya yang lembut di kulit, membantu meredakan gatal serta kutu."
  },
  {
    sku: "PRD-008",
    name: "Sisir Slicker Brush Self-Cleaning",
    category: "Perawatan & Grooming",
    animal: "Kucing & Anjing",
    weight: "150 g",
    price: 49000,
    stock: 21,
    image: "https://cc-west-usa.oss-us-west-1.aliyuncs.com/b6d7a693-2940-4182-8ce5-375c466d4601.jpg?x-oss-process=image/resize,m_fill,m_pad,w_800,h_800",
    desc: "Pin halus berujung bulat untuk mengangkat bulu rontok dan kusut dengan tombol pembersih sekali tekan."
  },
  {
    sku: "PRD-009",
    name: "Gunting Kuku Stainless + Safety Guard",
    category: "Perawatan & Grooming",
    animal: "Kucing & Anjing",
    weight: "120 g",
    price: 38000,
    stock: 17,
    image: "https://ae-pic-a1.aliexpress-media.com/kf/Sf209fe405abd4973a5bede3bed74169aW.png",
    desc: "Mata pisau presisi anti karat dilengkapi pelindung batas potong dan gagang karet anti selip."
  },
  {
    sku: "PRD-010",
    name: "Nutri-Plus Gel Multivitamin 120.5g",
    category: "Vitamin & Obat",
    animal: "Kucing & Anjing",
    weight: "120.5 g",
    price: 148000,
    stock: 9,
    image: "https://img.lazcdn.com/g/p/9ba6280b9e06d3cef33f17905a3717fb.jpg_720x720q80.jpg",
    desc: "Suplemen energi tinggi kaya vitamin dan mineral untuk masa pemulihan, pertumbuhan, atau nafsu makan menurun."
  },
  {
    sku: "PRD-011",
    name: "Obat Tetes Telinga Ear Care Antiseptik 30ml",
    category: "Vitamin & Obat",
    animal: "Kucing & Anjing",
    weight: "30 ml",
    price: 45000,
    stock: 15,
    image: "https://www.static-src.com/wcsstore/Indraprastha/images/catalog/full//91/MTA-36404712/no_brand_rainbow_ear_cleansear_obat_pembersih_telinga_kutu_kucing_anjing_30_ml_full01_iguekrkl.jpg",
    desc: "Cairan pembersih telinga rutin untuk mengangkat kotoran, mengurangi bau, dan mencegah iritasi ringan."
  },
  {
    sku: "PRD-012",
    name: "Kalung Lonceng Adjustable Nylon Reflector",
    category: "Aksesoris & Mainan",
    animal: "Kucing",
    weight: "35 g",
    price: 22000,
    stock: 40,
    image: "https://www.static-src.com/wcsstore/Indraprastha/images/catalog/full//catalog-image/110/MTA-127196885/no_brand_kalung_lonceng_polos_reflective_full01_a1a7f54b.jpg",
    desc: "Kalung ringan dengan buckle pengaman lepas cepat dan garis reflektif agar mudah terlihat saat malam hari."
  },
  {
    sku: "PRD-013",
    name: "Mainan Bola Karet Gigit Interaktif",
    category: "Aksesoris & Mainan",
    animal: "Anjing",
    weight: "110 g",
    price: 35000,
    stock: 27,
    image: "https://down-id.img.susercontent.com/file/id-11134233-7rbkb-mb26m0oo2v15a8",
    desc: "Bola karet food-grade tahan gigitan sekaligus membantu memijat gusi dan menyalurkan energi bermain."
  },
  {
    sku: "PRD-014",
    name: "Kandang Lipat Besi Size L (75x45x55 cm)",
    category: "Kandang & Perlengkapan",
    animal: "Kucing & Anjing",
    weight: "6.5 kg",
    price: 285000,
    stock: 6,
    image: "https://makassarhobi.com/wp-content/uploads/2025/03/t03.jpg",
    desc: "Rangka besi tebal anti karat sistem lipat praktis dilengkapi tatakan kotoran yang mudah dilepas dan dicuci."
  },
  {
    sku: "PRD-015",
    name: "Pet Cargo Carrier Travel Size M",
    category: "Kandang & Perlengkapan",
    animal: "Kucing",
    weight: "2.1 kg",
    price: 165000,
    stock: 8,
    image: "https://makassarhobi.com/wp-content/uploads/2020/04/pet-chargo-M.jpg",
    desc: "Tas kandang kokoh berventilasi luas dengan pengunci pintu ganda aman untuk kontrol klinik atau bepergian."
  },
  {
    sku: "PRD-016",
    name: "Pakan Campuran Hamster Premium Mix 500g",
    category: "Makanan Hewan",
    animal: "Hamster",
    weight: "500 g",
    price: 42000,
    stock: 24,
    image: "https://d2qjkwm11akmwu.cloudfront.net/products/720022_18-6-2021_10-20-27-1665825369.webp",
    desc: "Campuran biji-bijian, pelet nutrisi, dan vitamin lengkap untuk menjaga energi serta kesehatan gigi hamster."
  },
  {
    sku: "PRD-017",
    name: "Serbuk Kayu Bedding Hamster Aspen 10L",
    category: "Pasir & Kebersihan",
    animal: "Hamster",
    weight: "1 kg",
    price: 35000,
    stock: 20,
    image: "https://www.static-src.com/wcsstore/Indraprastha/images/catalog/full/catalog-image/109/MTA-181819809/brd-36213_chipsi-classic-serbuk-kayu-marmut-wood-pet-litter-12-5-kg_full01-9834bb1b.jpg",
    desc: "Alas kandang serbuk kayu alami lembut, minim debu, menyerap lembap dan mengurangi bau tidak sedap."
  },
  {
    sku: "PRD-018",
    name: "Roda Lari Silent Wheel Hamster 17cm",
    category: "Aksesoris & Mainan",
    animal: "Hamster",
    weight: "220 g",
    price: 58000,
    stock: 15,
    image: "https://www.static-src.com/wcsstore/Indraprastha/images/catalog/full/catalog-image/105/MTA-185824536/focat_full01.webp",
    desc: "Roda olahraga senyap dengan poros halus untuk menjaga hamster tetap aktif tanpa bising di malam hari."
  },
  {
    sku: "PRD-019",
    name: "Mencit Beku Feeder Mice Pack (10 pcs)",
    category: "Makanan Hewan",
    animal: "Ular",
    weight: "250 g",
    price: 65000,
    stock: 18,
    image: "https://micedirect.com/cdn/shop/files/MICE_SMALL_PINKIES_PINKIES.png?v=1780354278",
    desc: "Pakan beku higienis berkualitas untuk ular peliharaan seperti Ball Python dan Corn Snake, dikemas vakum."
  },
  {
    sku: "PRD-020",
    name: "Substrat Coco Husk Reptil & Ular 10L",
    category: "Pasir & Kebersihan",
    animal: "Ular",
    weight: "1.5 kg",
    price: 55000,
    stock: 14,
    image: "https://id-live-01.slatic.net/p/ca69f217cfe9c20e0fb02e14a7f24154.jpg",
    desc: "Alas terrarium serabut kelapa alami untuk menjaga kelembapan ideal dan kenyamanan ular saat ganti kulit."
  },
  {
    sku: "PRD-021",
    name: "Lampu Pemanas Reptil UVA/UVB + Termometer",
    category: "Kandang & Perlengkapan",
    animal: "Ular",
    weight: "450 g",
    price: 135000,
    stock: 10,
    image: "https://www.static-src.com/wcsstore/Indraprastha/images/catalog/full/catalog-image/MTA-166759850/nomoypet_bohlam_-_fitting_lampu_reptil_uva_uvb_lamp_penghangat_kandang_aquarium_kura-kura_reptil_iguana_turtle_reptile_sulcata_dudukan_rumah_full03_q9wixjhh.jpg",
    desc: "Lampu penghangat terrarium lengkap fitting untuk membantu kestabilan suhu tubuh dan metabolisme reptil."
  },
  {
    sku: "PRD-022",
    name: "Pakan Biji Burung Lovebird & Parkit 500g",
    category: "Makanan Hewan",
    animal: "Burung",
    weight: "500 g",
    price: 32000,
    stock: 30,
    image: "https://www.static-src.com/wcsstore/Indraprastha/images/catalog/full/catalog-image/112/MTA-176799081/brd-67115_milet-campur-millet-merah-dan-putih-1kg-pakan-burung-lovebird-parkit_full01-d6b5db59.jpg",
    desc: "Racikan milet putih, milet merah, dan biji pilihan bersih untuk menunjang kesehatan bulu serta suara burung."
  },
  {
    sku: "PRD-023",
    name: "Vitamin Burung Kicau & Imun 30ml",
    category: "Vitamin & Obat",
    animal: "Burung",
    weight: "30 ml",
    price: 38000,
    stock: 22,
    image: "https://img.lazcdn.com/g/p/9cd0464bf79543d4e89bb568bb3bf737.jpg_960x960q80.jpg_.webp",
    desc: "Suplemen tetes harian kaya multivitamin untuk meningkatkan stamina, daya tahan tubuh, dan rajin berkicau."
  },
  {
    sku: "PRD-024",
    name: "Sangkar Burung Besi Gantung + Tangkringan",
    category: "Kandang & Perlengkapan",
    animal: "Burung",
    weight: "2.8 kg",
    price: 195000,
    stock: 7,
    image: "https://filebroker-cdn.lazada.co.id/kf/Sa2a5bfbf10ad4622a61ea09dc6eed6cfV.jpg",
    desc: "Sangkar besi kokoh anti karat dilengkapi tangkringan, wadah pakan-minum, dan tatakan kotoran mudah dibersihkan."
  }
];

const GROOMING_PACKAGES = [
  {
    id: "GRM-01",
    name: "Mandi Sehat Reguler",
    duration: "60 menit",
    price: 75000,
    items: [
      "Mandi sampo premium sesuai jenis bulu",
      "Blow dry dan sisir bulu rapi",
      "Pembersihan telinga ringan",
      "Potong kuku dasar"
    ]
  },
  {
    id: "GRM-02",
    name: "Mandi Anti Kutu & Jamur",
    duration: "75 menit",
    price: 110000,
    items: [
      "Perendaman sampo medicated herbal",
      "Perawatan kulit sensitif & area lembap",
      "Pembersihan telinga antiseptik",
      "Potong kuku & parfum aman"
    ]
  },
  {
    id: "GRM-03",
    name: "Styling & Trim Rapi",
    duration: "90 menit",
    price: 135000,
    items: [
      "Mandi sehat lengkap",
      "Cukur rapi area kaki, wajah, dan sanitasi",
      "Styling model sesuai permintaan",
      "Kondisioner pelembut bulu"
    ]
  },
  {
    id: "GRM-04",
    name: "Complete Royal Spa",
    duration: "120 menit",
    price: 175000,
    items: [
      "Full grooming + anti kutu/jamur",
      "Masker bulu & pijat relaksasi ringan",
      "Sikat gigi khusus hewan",
      "Finishing serum kilau & vitamin ringan"
    ]
  },
  {
    id: "GRM-05",
    name: "Hamster Mini Care & Spa",
    duration: "35 menit",
    price: 45000,
    items: [
      "Mandi pasir kering (sand bath) khusus hamster",
      "Pembersihan bulu halus & area sekitar mata",
      "Cek panjang kuku & gigi depan ringan",
      "Pengecekan kesehatan umum & tips alas kandang"
    ]
  },
  {
    id: "GRM-06",
    name: "Ular Shedding & Reptile Care",
    duration: "45 menit",
    price: 65000,
    items: [
      "Perendaman air hangat aman untuk bantu ganti kulit",
      "Pembersihan sisik lembut & area ekor/mata",
      "Cek kebersihan kulit dari tungau & kelembapan tubuh",
      "Konsultasi suhu serta substrat terrarium ideal"
    ]
  },
  {
    id: "GRM-07",
    name: "Burung Bath, Nail & Feather Care",
    duration: "40 menit",
    price: 55000,
    items: [
      "Mandi semprot air hangat lembut sesuai jenis burung",
      "Perapian & potong kuku aman bebas stres",
      "Pembersihan sisik kaki & paruh ringan",
      "Pengeringan suhu hangat & pengecekan bulu sayap"
    ]
  }
];

const INITIAL_GROOMING_PACKAGES = GROOMING_PACKAGES;

const GROOMING_SLOTS = ["09:00", "11:00", "13:30", "15:30"];
const GROOMING_SLOT_CAPACITY = 2;

const INITIAL_SUPPLIERS = [
  {
    id: "SUP-001",
    name: "PT Royal Nusantara Pakan",
    contact: "Budi Santoso",
    phone: "081311223344",
    category: "Makanan Hewan & Vitamin"
  },
  {
    id: "SUP-002",
    name: "CV PawCare Distribusi",
    contact: "Rina Lestari",
    phone: "081355667788",
    category: "Pasir, Kebersihan & Grooming"
  },
  {
    id: "SUP-003",
    name: "UD Kandang & Aksesoris Jaya",
    contact: "Andi Pratama",
    phone: "081399887766",
    category: "Aksesoris, Mainan & Kandang"
  }
];

const INITIAL_PURCHASE_ORDERS = [
  {
    id: "PO-001",
    supplierId: "SUP-001",
    supplierName: "PT Royal Nusantara Pakan",
    sku: "PRD-010",
    productName: "Nutri-Plus Gel Multivitamin 120.5g",
    category: "Vitamin & Obat",
    qty: 10,
    orderDate: "23 Des 2026",
    supplyDate: "24 Des 2026",
    trackingNo: "JNE-PW-882910",
    eta: "24 Des 2026",
    receivedDate: null,
    status: "Dikirim",
    inspectionStatus: null,
    inspectionNote: ""
  }
];

const INITIAL_ADOPTABLE = [
  {
    id: "ADP-001",
    name: "Milo",
    species: "Kucing",
    breed: "Domestik Calico",
    age: "6 bulan",
    gender: "Betina",
    vaccine: "Vaksin lengkap",
    fee: 0,
    status: "Tersedia",
    image: "https://images.pexels.com/photos/26926404/pexels-photo-26926404/free-photo-of-calico-kitten-on-ground.jpeg",
    note: "Manja, aktif bermain tali, dan sudah terbiasa menggunakan litter box."
  },
  {
    id: "ADP-002",
    name: "Boby",
    species: "Anjing",
    breed: "Mix Kintamani",
    age: "10 bulan",
    gender: "Jantan",
    vaccine: "Vaksin lengkap",
    fee: 150000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/b/b7/Kintamanying.jpg",
    note: "Ramah kepada manusia, cerdas, dan sudah paham perintah duduk dasar."
  },
  {
    id: "ADP-003",
    name: "Luna",
    species: "Kucing",
    breed: "British Mix",
    age: "1 tahun",
    gender: "Betina",
    vaccine: "Steril & vaksin",
    fee: 200000,
    status: "Tersedia",
    image: "https://images.unsplash.com/photo-1649971451741-7deeac66e6f4?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    note: "Tenang, cocok untuk apartemen atau rumah indoor dengan lingkungan sejuk."
  },
  {
    id: "ADP-004",
    name: "Roki",
    species: "Anjing",
    breed: "Mix Terrier",
    age: "8 bulan",
    gender: "Jantan",
    vaccine: "Vaksin tahap 2",
    fee: 100000,
    status: "Tersedia",
    image: "https://images.pexels.com/photos/36587699/pexels-photo-36587699/free-photo-of-white-terrier-mix-dog-in-outdoor-field.jpeg?cs=tinysrgb&dpr=1&w=500",
    note: "Sangat energik, suka jalan sore, dan mudah akrab dengan anak-anak."
  },
  {
    id: "ADP-005",
    name: "Boba",
    species: "Hamster",
    breed: "Syrian Golden",
    age: "4 bulan",
    gender: "Jantan",
    vaccine: "Cek sehat dokter",
    fee: 45000,
    status: "Tersedia",
    image: "https://images.unsplash.com/photo-1425082661705-1834bfd09dca?fm=jpg&q=60&w=3000&auto=format&fit=crop",
    note: "Jinak dipegang tangan, aktif bermain roda lari di sore hingga malam hari."
  },
  {
    id: "ADP-006",
    name: "Sora",
    species: "Burung",
    breed: "Lovebird Fischer",
    age: "7 bulan",
    gender: "Betina",
    vaccine: "Cek kesehatan lengkap",
    fee: 180000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/4/4d/Fischer%27s_Lovebird%2C_%28Agapornis_fischeri%29%3B_side_view_of_pet_IMG_2309.jpg",
    note: "Ceria, warna bulu cerah sehat, dan sudah terbiasa makan biji milet campuran."
  },
  {
    id: "ADP-007",
    name: "Kora",
    species: "Ular",
    breed: "Ball Python Normal",
    age: "1 tahun",
    gender: "Jantan",
    vaccine: "Captive-bred & sehat",
    fee: 350000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/b/b6/Python_regius--_the_Royal_Python_%2821376489304%29.jpg",
    note: "Tenang dan sangat jinak untuk pemula, rutin makan mencit beku dan ganti kulit mulus."
  },
  {
    id: "ADP-008",
    name: "Ciko",
    species: "Burung",
    breed: "Cockatiel Lutino",
    age: "9 bulan",
    gender: "Betina",
    vaccine: "Cek kesehatan lengkap",
    fee: 250000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/2/2c/Calopsita_jade_2.jpg",
    note: "Suka bersiul lembut, mudah dijinakkan, dan cocok menjadi teman indoor di rumah."
  },
  {
    id: "ADP-009",
    name: "Nala",
    species: "Kucing",
    breed: "Ragdoll Mix",
    age: "11 bulan",
    gender: "Betina",
    vaccine: "Steril & vaksin",
    fee: 250000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/8/8d/Gato_Ragdoll_BreedingCat.jpg",
    note: "Lembut, suka digendong, dan sangat tenang berada di lingkungan keluarga."
  },
  {
    id: "ADP-010",
    name: "Oyen",
    species: "Kucing",
    breed: "Tabby Orange",
    age: "5 bulan",
    gender: "Jantan",
    vaccine: "Vaksin lengkap",
    fee: 0,
    status: "Tersedia",
    image: "https://images.unsplash.com/photo-1548546738-8509cb246ed3?fm=jpg&q=60&w=3000&auto=format&fit=crop",
    note: "Ceria, suka mengejar bola kecil, dan nafsu makan sangat baik."
  },
  {
    id: "ADP-011",
    name: "Kimi",
    species: "Kucing",
    breed: "Domestik Kitten",
    age: "3 bulan",
    gender: "Betina",
    vaccine: "Vaksin tahap 1",
    fee: 0,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/c/c1/Six_weeks_old_cat_%28aka%29.jpg",
    note: "Penasaran, lincah, dan sudah belajar menggunakan litter box secara mandiri."
  },
  {
    id: "ADP-012",
    name: "Bruno",
    species: "Anjing",
    breed: "Pembroke Welsh Corgi",
    age: "1 tahun",
    gender: "Jantan",
    vaccine: "Vaksin lengkap",
    fee: 350000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/9/99/Welsh_Pembroke_Corgi.jpg",
    note: "Cerdas, penyayang, dan suka menemani aktivitas ringan di dalam maupun luar rumah."
  },
  {
    id: "ADP-013",
    name: "Bella",
    species: "Anjing",
    breed: "Beagle",
    age: "7 bulan",
    gender: "Betina",
    vaccine: "Vaksin lengkap",
    fee: 250000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/c/c9/Puppy_beagle.jpg",
    note: "Ramah kepada tamu, aktif bermain, dan mudah dilatih dengan camilan."
  },
  {
    id: "ADP-014",
    name: "Max",
    species: "Anjing",
    breed: "Golden Retriever",
    age: "6 bulan",
    gender: "Jantan",
    vaccine: "Vaksin lengkap",
    fee: 400000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/b/b4/Golden_Retriever_puppy_standing.jpg",
    note: "Sangat bersahabat dengan anak-anak, patuh, dan gemar bermain lempar bola."
  },
  {
    id: "ADP-015",
    name: "Piko",
    species: "Hamster",
    breed: "Roborovski Dwarf",
    age: "3 bulan",
    gender: "Betina",
    vaccine: "Cek sehat dokter",
    fee: 40000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/d/d3/Photo_of_Roborovski_Hamster.jpg",
    note: "Ukuran mungil lincah, sangat suka berlari di silent wheel setiap malam."
  },
  {
    id: "ADP-016",
    name: "Mimi",
    species: "Hamster",
    breed: "Roborovski Mini",
    age: "4 bulan",
    gender: "Betina",
    vaccine: "Cek sehat dokter",
    fee: 45000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/7/75/Dwarf_roborovski_hamster.jpg",
    note: "Bulu halus bersih, gemar menggali serbuk kayu dan bersembunyi di terowongan."
  },
  {
    id: "ADP-017",
    name: "Snowy",
    species: "Hamster",
    breed: "Winter White Pearl",
    age: "3.5 bulan",
    gender: "Jantan",
    vaccine: "Cek sehat dokter",
    fee: 50000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/c/cb/Phodopus_sungorus_Pearl.jpg",
    note: "Tenang dan mudah dipegang, warna bulu putih mutiara yang menggemaskan."
  },
  {
    id: "ADP-018",
    name: "Bima",
    species: "Hamster",
    breed: "Winter White Sapphire",
    age: "5 bulan",
    gender: "Jantan",
    vaccine: "Cek sehat dokter",
    fee: 50000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/8/8d/Winter_white_hamster_sapphire.jpg",
    note: "Sehat, jinak untuk pemula, dan terbiasa makan biji campuran premium."
  },
  {
    id: "ADP-019",
    name: "Ember",
    species: "Ular",
    breed: "Corn Snake Normal",
    age: "10 bulan",
    gender: "Betina",
    vaccine: "Captive-bred & sehat",
    fee: 300000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/CornSnake.jpg/250px-CornSnake.jpg",
    note: "Warna oranye cerah, tidak berbisa, dan sangat cocok untuk pemula reptil."
  },
  {
    id: "ADP-020",
    name: "Scarlet",
    species: "Ular",
    breed: "Kingsnake Scarlet",
    age: "1.2 tahun",
    gender: "Jantan",
    vaccine: "Captive-bred & sehat",
    fee: 420000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Lampropeltis_elapsoides.jpg/250px-Lampropeltis_elapsoides.jpg",
    note: "Corak merah-hitam mencolok, aktif menjelajah, dan terbiasa makan mencit beku."
  },
  {
    id: "ADP-021",
    name: "Sera",
    species: "Ular",
    breed: "Eastern Milk Snake",
    age: "11 bulan",
    gender: "Betina",
    vaccine: "Captive-bred & sehat",
    fee: 380000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Eastern_Milksnake_%28Lampropeltis_triangulum%291.jpg/250px-Eastern_Milksnake_%28Lampropeltis_triangulum%291.jpg",
    note: "Tidak berbisa, corak kontras menarik, dan jadwal makan serta shedding stabil."
  },
  {
    id: "ADP-022",
    name: "Vero",
    species: "Ular",
    breed: "Green Tree Python",
    age: "1.5 tahun",
    gender: "Jantan",
    vaccine: "Captive-bred & sehat",
    fee: 550000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/M._viridis.jpg/250px-M._viridis.jpg",
    note: "Warna hijau eksotis, tenang bertengger di dahan terrarium dengan lampu hangat."
  },
  {
    id: "ADP-023",
    name: "Bluey",
    species: "Burung",
    breed: "Budgie / Parkit Biru",
    age: "6 bulan",
    gender: "Jantan",
    vaccine: "Cek kesehatan lengkap",
    fee: 95000,
    status: "Tersedia",
    image: "https://images.pexels.com/photos/29184927/pexels-photo-29184927/free-photo-of-vibrant-blue-parakeet-perched-on-a-branch.jpeg?cs=tinysrgb&dpr=1&w=3000",
    note: "Lincah berkicau di pagi hari, mudah akrab dengan pemilik, dan bulu biru cerah."
  },
  {
    id: "ADP-024",
    name: "Sunny",
    species: "Burung",
    breed: "Sun Conure",
    age: "8 bulan",
    gender: "Betina",
    vaccine: "Cek kesehatan lengkap",
    fee: 450000,
    status: "Tersedia",
    image: "https://images.pexels.com/photos/6424463/pexels-photo-6424463.jpeg?cs=tinysrgb&dpr=1&w=3000",
    note: "Manja, pintar meniru nada suara, dan warna bulu kuning-oranye sangat menawan."
  },
  {
    id: "ADP-025",
    name: "Rio",
    species: "Burung",
    breed: "Blue-and-Yellow Macaw",
    age: "1.5 tahun",
    gender: "Jantan",
    vaccine: "Cek kesehatan lengkap",
    fee: 650000,
    status: "Tersedia",
    image: "https://upload.wikimedia.org/wikipedia/commons/e/ea/Blue-and-Yellow-Macaw-Age-of-Chivarly.jpg",
    note: "Cerdas, interaktif, sudah terbiasa bertengger di tangkringan dan bersosialisasi."
  }
];

const INITIAL_USER_PETS = [
  {
    id: "PET-001",
    name: "Mochi",
    species: "Kucing",
    age: "1.5 tahun",
    image: "https://upload.wikimedia.org/wikipedia/commons/8/81/Persialainen.jpg"
  }
];

const DEMO_ACCOUNTS = [
  {
    id: "PLG-001",
    email: "pelanggan@petworld.id",
    password: "123456",
    name: "Pelanggan PetWorld",
    phone: "081298765432",
    address: "Jl. Telekomunikasi No. 1, Bandung",
    role: "customer"
  },
  {
    id: "ADM-001",
    email: "admin@petworld.id",
    password: "admin123",
    name: "Admin Kelompok 6",
    phone: "081112223334",
    address: "Kantor PetWorld Bandung",
    role: "admin",
    gender: "Laki-laki",
    age: 21
  },
  {
    id: "SUP-001",
    email: "supplier@petworld.id",
    password: "supplier123",
    name: "PT Royal Nusantara Pakan",
    phone: "081311223344",
    address: "Kawasan Industri Cikarang",
    role: "supplier",
    supplierId: "SUP-001"
  }
];
