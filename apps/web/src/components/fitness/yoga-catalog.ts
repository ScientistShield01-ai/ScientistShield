// Stable API slugs identify lessons even when titles or translations change.
// A course may cover several topics. Missing entries never unlock a practice.
export interface YogaTopic {
  label: string;
  photo: string;
  slug?: string;
  children?: YogaTopic[];
}

function group(label: string, photo: string, children: YogaTopic[]): YogaTopic {
  return { label, photo, children };
}

function topic(label: string, photo: string, slug?: string): YogaTopic {
  return { label, photo, slug };
}

export const hathaYoga = group("Hatha Yoga", "warrior", [
  group("Asana", "warrior", [
    group("Beginner", "lunge", [
      group("Pawanmuktasana", "lunge", [
        topic("Part 1 · Joint mobility", "lunge", "prarambhik-sthiti-pawanmuktasana-part-1-joint-awakening"),
        topic("Part 2 · Abdominal group", "balance", "pawanmuktasana-part-2-digestive-abdominal-group"),
        topic("Part 3 · Shakti Bandha", "bow", "pawanmuktasana-part-3-shakti-bandha-asanas"),
      ]),
      group("Eye exercises", "gesture", [
        topic("Yogic eye exercises", "gesture", "yogic-eye-exercises-palming-and-drishti-prep"),
      ]),
      group("Relaxation", "extension", [
        topic("Shavasana & Matsya Kridasana", "extension", "shavasana-matsya-kridasana-relaxation"),
      ]),
      group("Meditation", "stillness", [
        topic("Meditation postures", "lunge", "meditation-asanas-and-hasta-mudras"),
        topic("Pratyahara", "balance", "pratyahara-stillness-kayasthairya-and-antar-mouna"),
        topic("Soham & chakra meditation", "bow", "soham-ajapa-japa-and-sushumna-chakra-dhyana"),
      ]),
      topic("Vajrasana", "abdomen", "vajrasana-group-foundations-marjari-shashank-ushtrasana"),
      topic("Standing poses", "warrior", "standing-asanas-tadasana-tiryak-kati-chakrasana-trikonasana"),
      topic("Sun salutation", "bow", "surya-and-chandra-namaskara-flows"),
      topic("Moon salutation", "balance", "surya-and-chandra-namaskara-flows"),
    ]),
    group("Intermediate", "balance", [
      topic("Lotus poses", "lunge", "padmasana-forward-backward-spinal-levers"),
      topic("Back bends", "balance", "padmasana-forward-backward-spinal-levers"),
      topic("Forward bends", "bow", "padmasana-forward-backward-spinal-levers"),
      topic("Twists", "warrior", "spinal-twisting-group-meru-wakrasana-ardha-matsyendrasana"),
      group("Inversions", "gesture", [
        topic("Vipareeta Karani", "lunge", "inversion-foundation-vipareeta-karani"),
        topic("Sarvangasana & Halasana", "balance", "sarvangasana-and-halasana-with-matsyasana-counterpose"),
        topic("Salamba Sirshasana", "bow", "salamba-sirshasana-classical-headstand"),
      ]),
      topic("Balance", "stillness", "bakasana-and-santolanasana-balances"),
    ]),
    group("Advanced", "bow", [
      topic("Spinal & hip mastery", "lunge", "advanced-spinal-and-hip-mastery-chakrasana-hanumanasana"),
      topic("Arm levers", "balance", "advanced-arm-levers-mayurasana-vrischikasana"),
    ]),
  ]),
  group("Pranayama", "breath", [
    topic("परिचय", "stillness"),
    topic("श्वसन की मूल बातें", "abdomen", "full-yogic-breathing-integration"),
    topic("नाड़ी शोधन", "breath", "nadi-shodhana-pranayama-techniques-1-and-2"),
    topic("शीतली", "gesture", "sheetali-sheetkari-and-bhramari-pranayama"),
    topic("शीतकारी", "lunge", "sheetali-sheetkari-and-bhramari-pranayama"),
    topic("भ्रामरी", "stillness", "sheetali-sheetkari-and-bhramari-pranayama"),
    topic("उज्जायी", "warrior", "ujjayi-pranayama-technique-1-psychic-breath"),
    topic("भस्त्रिका", "abdomen", "kumbhaka-pranayama-nadi-shodhana-bhastrika-kapalbhati"),
    topic("कपालभाति", "extension", "kumbhaka-pranayama-nadi-shodhana-bhastrika-kapalbhati"),
    topic("मूर्च्छा", "gesture"),
    topic("सूर्यभेद", "breath", "kumbhaka-pranayama-nadi-shodhana-bhastrika-kapalbhati"),
  ]),
  group("Mudra", "gesture", [
    group("हस्त", "gesture", [
      topic("ज्ञान मुद्रा", "gesture", "meditation-asanas-and-hasta-mudras"),
      topic("चिन मुद्रा", "stillness", "meditation-asanas-and-hasta-mudras"),
      topic("योनि मुद्रा", "warrior", "hridaya-yoni-and-shanmukhi-pratyahara-mudras"),
      topic("भैरव मुद्रा", "abdomen", "meditation-asanas-and-hasta-mudras"),
      topic("हृदय मुद्रा", "lunge", "hridaya-yoni-and-shanmukhi-pratyahara-mudras"),
    ]),
    group("मन", "stillness", [
      topic("शाम्भवी मुद्रा", "stillness", "mana-and-kaya-mudras-shambhavi-khechari-prana"),
      topic("नासिकाग्र दृष्टि", "warrior"),
      topic("खेचरी मुद्रा", "abdomen", "mana-and-kaya-mudras-shambhavi-khechari-prana"),
      topic("काकी मुद्रा", "lunge", "mana-and-kaya-mudras-shambhavi-khechari-prana"),
      topic("भुजंगिनी मुद्रा", "breath"),
      topic("भूचरी मुद्रा", "extension"),
      topic("आकाशी मुद्रा", "bow"),
      topic("षण्मुखी मुद्रा", "balance", "hridaya-yoni-and-shanmukhi-pratyahara-mudras"),
      topic("उन्मनी मुद्रा", "gesture"),
    ]),
    group("काया", "warrior", [
      topic("विपरीतकरणी मुद्रा", "warrior", "mana-and-kaya-mudras-shambhavi-khechari-prana"),
      topic("पाशिनी मुद्रा", "abdomen"),
      topic("प्राण मुद्रा", "lunge", "mana-and-kaya-mudras-shambhavi-khechari-prana"),
      topic("योग मुद्रा", "breath"),
      topic("माण्डुकी मुद्रा", "extension"),
      topic("तड़ागी मुद्रा", "bow"),
    ]),
    group("बन्ध", "abdomen", [
      topic("महा मुद्रा", "abdomen", "bandha-and-adhara-mudras-maha-mudra-bheda-vedha"),
      topic("महा भेद मुद्रा", "lunge", "bandha-and-adhara-mudras-maha-mudra-bheda-vedha"),
      topic("महा वेध मुद्रा", "breath", "bandha-and-adhara-mudras-maha-mudra-bheda-vedha"),
    ]),
    group("आधार", "lunge", [
      topic("अश्विनी मुद्रा", "lunge", "bandha-and-adhara-mudras-maha-mudra-bheda-vedha"),
      topic("वज्रोली/सहजोली मुद्रा", "breath"),
    ]),
  ]),
  group("Bandha", "abdomen", [
    topic("Jalandhara Bandha", "lunge", "jalandhara-and-moola-bandha-individual-locks"),
    topic("Moola Bandha", "balance", "jalandhara-and-moola-bandha-individual-locks"),
    topic("Uddiyana Bandha", "bow", "uddiyana-bandha-and-agnisara-kriya"),
    topic("Maha Bandha", "warrior", "maha-bandha-the-great-triple-lock"),
  ]),
  group("Shatkarma", "stillness", [
    topic("Trataka", "lunge", "trataka-and-jala-neti-hygiene-guide"),
    topic("Jala Neti", "balance", "trataka-and-jala-neti-hygiene-guide"),
    topic("Dhauti, Nauli & Basti", "bow", "classical-shatkarma-reference-study-dhauti-nauli-basti"),
  ]),
]);
