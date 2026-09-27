export interface DailyQuestion {
  id: string;
  question: string;
  options: string[];
  correctOption: number;
  explanation: string;
  reward: number;
}

export const DAILY_QUESTIONS: DailyQuestion[] = [
  { id: "film-001", question: "Who directed the 1993 film Jurassic Park?", options: ["James Cameron", "Steven Spielberg", "George Lucas", "Tim Burton"], correctOption: 1, explanation: "Steven Spielberg directed Jurassic Park.", reward: 10 },
  { id: "film-002", question: "What is the name of the coffee shop in Friends?", options: ["Central Perk", "Cafe Nervosa", "Monk's Cafe", "The Peach Pit"], correctOption: 0, explanation: "The friends regularly meet at Central Perk.", reward: 10 },
  { id: "film-003", question: "Which character is known as the 'Boy Who Lived' in Harry Potter?", options: ["Neville Longbottom", "Ron Weasley", "Harry Potter", "Draco Malfoy"], correctOption: 2, explanation: "Harry Potter is known as the Boy Who Lived.", reward: 10 },
  { id: "film-004", question: "What is the name of the kingdom in Black Panther?", options: ["Genovia", "Wakanda", "Zamunda", "Latveria"], correctOption: 1, explanation: "Black Panther is set in the fictional African nation of Wakanda.", reward: 10 },
  { id: "film-005", question: "In The Matrix, which pill does Neo take?", options: ["The blue pill", "The red pill", "The white pill", "The green pill"], correctOption: 1, explanation: "Neo chooses the red pill, which reveals the truth about the Matrix.", reward: 10 },
  { id: "film-006", question: "Who is Simba's father in The Lion King?", options: ["Scar", "Rafiki", "Mufasa", "Zazu"], correctOption: 2, explanation: "Mufasa is Simba's father and the king of the Pride Lands.", reward: 10 },
  { id: "film-007", question: "What is the name of the cowboy toy in Toy Story?", options: ["Buzz", "Woody", "Rex", "Slink"], correctOption: 1, explanation: "Woody is the cowboy doll voiced by Tom Hanks.", reward: 10 },
  { id: "film-008", question: "Who directed Inception?", options: ["Denis Villeneuve", "Christopher Nolan", "David Fincher", "Ridley Scott"], correctOption: 1, explanation: "Christopher Nolan wrote and directed Inception.", reward: 10 },
  { id: "film-009", question: "What is the name of the fictional town in Stranger Things?", options: ["Riverdale", "Hawkins", "Sunnydale", "Derry"], correctOption: 1, explanation: "Stranger Things takes place mainly in Hawkins, Indiana.", reward: 10 },
  { id: "film-010", question: "Which droid is Luke Skywalker's companion in Star Wars?", options: ["BB-8", "C-3PO", "R2-D2", "K-2SO"], correctOption: 2, explanation: "R2-D2 accompanies Luke on many of his adventures.", reward: 10 },
  { id: "film-011", question: "What is the name of the school in the X-Men films?", options: ["Xavier's School for Gifted Youngsters", "Starfleet Academy", "Hogwarts School", "Sky High"], correctOption: 0, explanation: "Professor X's school is called Xavier's School for Gifted Youngsters.", reward: 10 },
  { id: "film-012", question: "In Finding Nemo, what kind of fish is Nemo?", options: ["Blue tang", "Clownfish", "Pufferfish", "Angelfish"], correctOption: 1, explanation: "Nemo is a clownfish, like his father Marlin.", reward: 10 },
  { id: "film-013", question: "What is the name of the continent where most of Game of Thrones takes place?", options: ["Essos", "Sothoryos", "Westeros", "Ulthos"], correctOption: 2, explanation: "Most of Game of Thrones is set in Westeros.", reward: 10 },
  { id: "film-014", question: "Who is the main character in the Mission: Impossible films?", options: ["Jason Bourne", "James Bond", "Ethan Hunt", "Jack Ryan"], correctOption: 2, explanation: "Tom Cruise plays IMF agent Ethan Hunt.", reward: 10 },
];

export function getNairobiQuizDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function getDailyQuestion(now = new Date()): DailyQuestion & { date: string } {
  const date = getNairobiQuizDate(now);
  const [year, month, day] = date.split("-").map(Number);
  const dayIndex = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  const questionIndex = ((dayIndex % DAILY_QUESTIONS.length) + DAILY_QUESTIONS.length) % DAILY_QUESTIONS.length;
  return { ...DAILY_QUESTIONS[questionIndex], date };
}