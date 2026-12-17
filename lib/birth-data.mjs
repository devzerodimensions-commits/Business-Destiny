// Reference tables for birth-chart calculators.
const rows = `Ketu|Ashwini Kumaras|Horse's head|Deva|Chu Che Cho La|Swift, helpful and eager to begin
Venus|Yama|Womb|Manushya|Li Lu Le Lo|Intense, creative and able to carry responsibility
Sun|Agni|Razor or flame|Rakshasa|A I U E|Sharp, determined and honest
Moon|Brahma|Cart|Manushya|O Va Vi Vu|Attractive, steady and fond of growth
Mars|Soma|Deer's head|Deva|Ve Vo Ka Ki|Curious, gentle and always searching
Rahu|Rudra|Teardrop|Manushya|Ku Gha Na Chha|Thoughtful, stormy and capable of renewal
Jupiter|Aditi|Quiver of arrows|Deva|Ke Ko Ha Hi|Hopeful, generous and good at starting again
Saturn|Brihaspati|Flower or circle|Deva|Hu He Ho Da|Nourishing, dutiful and dependable
Mercury|The Nagas|Coiled serpent|Rakshasa|Di Du De Do|Perceptive, persuasive and private
Ketu|The Pitris|Throne|Rakshasa|Ma Mi Mu Me|Dignified, loyal to roots and tradition
Venus|Bhaga|Front legs of a bed|Manushya|Mo Ta Ti Tu|Warm, artistic and fond of good company
Sun|Aryaman|Back legs of a bed|Manushya|Te To Pa Pi|Reliable, fair and good at agreements
Moon|Savitar|Hand|Deva|Pu Sha Na Tha|Skilled, clever and quick with the hands
Mars|Tvashtar|Bright jewel|Rakshasa|Pe Po Ra Ri|Stylish, inventive and a maker at heart
Rahu|Vayu|Young shoot|Deva|Ru Re Ro Ta|Independent, adaptable and diplomatic
Jupiter|Indra and Agni|Triumphal arch|Rakshasa|Ti Tu Te To|Goal-driven, competitive and persistent
Saturn|Mitra|Lotus|Deva|Na Ni Nu Ne|Devoted, cooperative and good with groups
Mercury|Indra|Umbrella or earring|Rakshasa|No Ya Yi Yu|Protective, senior and resourceful
Ketu|Nirriti|Bundle of roots|Rakshasa|Ye Yo Bha Bhi|Investigative, direct and drawn to first causes
Venus|Apah|Fan or tusk|Manushya|Bhu Dha Pha Dha|Optimistic, proud and persuasive
Sun|Vishvadevas|Elephant's tusk|Manushya|Bhe Bho Ja Ji|Principled, patient and built to last
Moon|Vishnu|Ear|Deva|Ju Je Jo Gha|A listener and learner who connects people
Mars|The Vasus|Drum|Rakshasa|Ga Gi Gu Ge|Rhythmic, wealthy in ideas and ambitious
Rahu|Varuna|Empty circle|Rakshasa|Go Sa Si Su|Analytical, independent and healing
Jupiter|Aja Ekapada|Front of a funeral cot|Manushya|Se So Da Di|Idealistic, intense and original
Saturn|Ahir Budhnya|Back of a funeral cot|Manushya|Du Tha Jha Na|Calm, deep and compassionate
Mercury|Pushan|Fish|Deva|De Do Cha Chi|Kind, imaginative and a good companion`;
export const nakshatraData = rows.split('\n').map((row) => {
  const [lord, deity, symbol, gana, syllables, nature] = row.split('|');
  return { lord, deity, symbol, gana, syllables: syllables.split(' '), nature };
});
/** First syllables for a sign: its nine nakshatra quarters. */
export const signSyllables = (sign) =>
  Array.from({ length: 9 }, (_, i) => {
    const quarter = sign * 9 + i;
    return nakshatraData[Math.floor(quarter / 4)].syllables[quarter % 4];
  });
export const signTraits = [
  ['Fire', 'Direct, brave and quick to act. You recharge through movement and fresh challenges.'],
  ['Earth', 'Steady, sensual and loyal. You feel safe with comfort, routine and people who keep their word.'],
  ['Air', 'Curious, talkative and versatile. You settle your feelings by discussing them.'],
  ['Water', 'Caring, protective and tied to home. Your memory for feeling is long.'],
  ['Fire', 'Warm, proud and generous. You thrive when your effort is seen and valued.'],
  ['Earth', 'Observant, practical and helpful. You calm down by putting things in order.'],
  ['Air', 'Fair-minded, sociable and graceful. Harmony with others steadies you.'],
  ['Water', 'Intense, private and resilient. You trust slowly and then deeply.'],
  ['Fire', 'Hopeful, frank and philosophical. You need space, meaning and a horizon.'],
  ['Earth', 'Responsible, reserved and persistent. Achievement gives you emotional security.'],
  ['Air', 'Independent, humane and inventive. You care widely and need your freedom.'],
  ['Water', 'Compassionate, imaginative and receptive. Quiet time restores you.'],
];
export const rudraksha = {
  sun: ['1 Mukhi (or 12 Mukhi)', 'Sunday', 'Confidence, leadership and vitality'],
  moon: ['2 Mukhi', 'Monday', 'Emotional balance and harmony in relationships'],
  mars: ['3 Mukhi', 'Tuesday', 'Courage, energy and freedom from old burdens'],
  mercury: ['4 Mukhi', 'Wednesday', 'Learning, speech and concentration'],
  jupiter: ['5 Mukhi', 'Thursday', 'Wisdom, calm and good guidance'],
  venus: ['6 Mukhi', 'Friday', 'Creativity, comfort and affection'],
  saturn: ['7 Mukhi', 'Saturday', 'Patience, stability and steady finances'],
  rahu: ['8 Mukhi', 'Saturday', 'Clearing obstacles and confusion'],
  ketu: ['9 Mukhi', 'Tuesday', 'Inner strength and release from fear'],
};
export const lalKitab = {
  sun: ['Offer water to the rising Sun.', 'Keep your word to your father and to officials.'],
  moon: ['Seek your mother’s or an elder’s blessing.', 'Share milk or rice with someone in need.'],
  mars: ['Share something sweet with siblings or friends.', 'Plant and care for a neem tree if you have space.'],
  mercury: ['Give green vegetables or school supplies to children.', 'Speak gently to sisters, daughters and aunts.'],
  jupiter: ['Serve teachers and elders.', 'Water a peepal tree, or donate yellow lentils.'],
  venus: ['Respect your spouse and keep your home fragrant and clean.', 'Donate curd, ghee or clean white clothes.'],
  saturn: ['Feed people who do hard manual work, and pay workers on time.', 'Donate mustard oil or a warm blanket on Saturday.'],
  rahu: ['Keep electrical items and drains at home in good repair.', 'Donate barley or coconut; avoid intoxicants.'],
  ketu: ['Feed and care for dogs.', 'Donate a blanket or sesame seeds, and keep promises to your children.'],
};
export const nodeAxis = [
  ['yourself, your identity and independence', 'partnership, compromise and other people'],
  ['money, speech and family values', 'shared resources, secrets and sudden change'],
  ['courage, skills and communication', 'belief, teachers and long journeys'],
  ['home, property and inner peace', 'career, status and public duty'],
  ['creativity, children and speculation', 'networks, income and large groups'],
  ['work, service and beating competition', 'rest, retreat and letting go'],
];
// name lists: compact, spelled in Roman script, first names only
const names = {
  hindu: {
    boy: 'Aarav Aditya Advait Akash Aman Amit Anand Aniket Arjun Aryan Ashwin Atharv Ayaan Bhavesh Bhavin Bhuvan Chaitanya Chetan Chirag Chinmay Daksh Darshan Deepak Dev Devansh Dhairya Dhruv Dinesh Divit Eshan Gagan Ganesh Gaurav Girish Gopal Harsh Harshit Hemant Hitesh Himanshu Hrithik Ishaan Ishan Jagdish Jainil Jatin Jay Jayesh Jignesh Kabir Karan Kartik Kaushal Keshav Ketan Krish Krishna Kunal Kush Laksh Lakshay Lalit Lokesh Madhav Mahesh Manan Manav Meet Mihir Mohit Mukesh Naman Nakul Navin Neel Nikhil Nirav Nishant Om Ojas Parth Pranav Prateek Prem Pulkit Rahul Raj Rajesh Ravi Reyansh Rishabh Rishi Rohan Rudra Sahil Samarth Sanjay Shaurya Shivansh Shreyas Siddharth Soham Suresh Tanish Tanmay Tejas Tilak Tushar Uday Ujjwal Umang Utkarsh Vaibhav Varun Vedant Vihaan Vikram Viraj Vivaan Vivek Yash Yatharth Yogesh Yug Lohit Ekansh Ekalavya Phalgun Fenil Ghanshyam Dheer Dhanush Bhargav Bhaskar',
    girl: 'Aadhya Aaradhya Aditi Aishwarya Akshara Ananya Anika Anjali Anvi Aarohi Asha Avani Bhavna Bhoomi Bhumika Chaitali Charvi Chhaya Chitra Damini Darshana Deepika Devanshi Devika Dhara Dhriti Diya Disha Divya Drashti Ekta Esha Falguni Gargi Gauri Geeta Gita Gunjan Harini Heena Hetal Hiral Himani Ira Isha Ishita Janki Janvi Jhanvi Jiya Juhi Jyoti Kajal Kavya Keya Khushi Kinjal Kiara Komal Krisha Kriti Krupa Lata Lavanya Leela Lekha Madhavi Mahi Mansi Meera Megha Mira Mitali Mukta Myra Naina Nandini Navya Neha Nidhi Nisha Nitya Ojasvi Pallavi Pari Pihu Pooja Prachi Prisha Priya Purvi Radha Rashi Reema Rekha Ridhima Riya Roshni Ruchi Saanvi Sakshi Samaira Sanvi Sara Shreya Shruti Siya Sneha Sonal Suhani Swara Tanvi Tara Tejal Trisha Tulsi Urmi Urvashi Uma Vaidehi Vani Vidhi Vidya Viha Yamini Yashvi Yogita Zeel Cheshta Lopa Leher Bhakti Dhwani Phalguni Jheel',
  },
  muslim: {
    boy: 'Aamir Aarif Abdul Adil Ahmed Ali Amaan Arman Asif Ayaan Bilal Danish Ehsan Fahad Faisal Farhan Faizan Hamza Haris Hasan Ibrahim Idris Imran Irfan Ismail Junaid Kabir Kamran Karim Khalid Mohsin Mustafa Nadeem Nasir Omar Qasim Rehan Rizwan Saad Salman Samir Shahid Sohail Tariq Usman Wasim Yasin Yusuf Zaid Zain Zubair',
    girl: 'Aaliya Aisha Alina Amina Anam Ayesha Bushra Dua Fatima Farah Hafsa Hana Heena Hiba Inaya Iqra Jannat Khadija Laiba Layla Maryam Mahira Nadia Naziya Noor Rabia Rania Rukhsar Saba Sadia Safiya Saira Sana Shabana Shifa Sofia Sumaiya Tahira Uzma Yasmin Zainab Zara Zoya',
  },
  sikh: {
    boy: 'Amandeep Amrit Angad Arshdeep Balraj Charanjit Daljeet Dilpreet Ekam Fateh Gurbaaz Gurdeep Gurpreet Harjot Harman Harpreet Inder Jagdeep Jasdeep Jaspreet Karanvir Kulwant Lakhbir Mandeep Manpreet Navjot Nihal Pavandeep Prabhjot Rajveer Ranveer Sahib Simran Sukhdeep Tejinder Uday Veer Yuvraj Zorawar',
    girl: 'Amanpreet Amrita Anmol Asees Balpreet Charanjeet Daljit Ekam Gurleen Gurnoor Harleen Harnoor Ishmeet Jasleen Jasmeet Kirat Kirandeep Loveleen Mehar Manjot Navneet Nimrat Prabhleen Ravneet Rupinder Sehaj Simran Sukhmani Taran Upinder Veera Yashmeet',
  },
  christian: {
    boy: 'Aaron Abel Adam Alan Andrew Anthony Benjamin Caleb Christopher Daniel David Dennis Edwin Elijah Ethan Francis Gabriel George Henry Isaac Jacob James Joel John Jonathan Joseph Joshua Kevin Leo Lucas Mark Martin Matthew Michael Nathan Noel Oliver Patrick Paul Peter Philip Robin Ryan Samuel Simon Stephen Thomas Timothy Victor William Xavier Zachary',
    girl: 'Abigail Agnes Alice Angela Anna Annie Bella Catherine Celine Chloe Clara Daisy Diana Elizabeth Emily Emma Eva Faith Grace Hannah Helen Irene Isabella Jane Jennifer Joanna Julia Karen Lily Linda Lisa Lucy Maria Mary Mercy Monica Nancy Natasha Nina Olivia Pamela Rachel Rebecca Rita Rose Ruth Sarah Sharon Sophia Stella Susan Teresa Veronica Victoria Vivian Zoe',
  },
};
/** Names filtered by starting letter or by the syllables of a Moon sign. */
export function babyNames({ letter = '', rashi = '', gender = '', religion = '' }) {
  const syllables = rashi === '' || rashi === undefined ? null : signSyllables(Number(rashi)).map((s) => s.toLowerCase());
  return Object.entries(names)
    .filter(([key]) => !religion || key === religion)
    .flatMap(([faith, sets]) =>
      Object.entries(sets)
        .filter(([key]) => !gender || key === gender)
        .flatMap(([kind, list]) => list.split(' ').map((name) => ({ name, faith, gender: kind }))),
    )
    .filter(({ name }) => {
      const lower = name.toLowerCase();
      if (letter && !lower.startsWith(letter.toLowerCase())) return false;
      return !syllables || syllables.some((s) => lower.startsWith(s));
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
