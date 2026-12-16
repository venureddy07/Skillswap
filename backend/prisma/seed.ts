import { PrismaClient, SkillCategory, SkillType, ProficiencyLevel } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_SKILLS: Array<{ name: string; slug: string; category: SkillCategory }> = [
  { name: 'Python', slug: 'python', category: SkillCategory.PROGRAMMING },
  { name: 'TypeScript', slug: 'typescript', category: SkillCategory.PROGRAMMING },
  { name: 'React.js', slug: 'react-js', category: SkillCategory.WEB_DEVELOPMENT },
  { name: 'Node.js', slug: 'node-js', category: SkillCategory.WEB_DEVELOPMENT },
  { name: 'UI/UX Design', slug: 'ui-ux-design', category: SkillCategory.DESIGN },
  { name: 'Figma', slug: 'figma', category: SkillCategory.DESIGN },
  { name: 'Data Visualization', slug: 'data-visualization', category: SkillCategory.DATA_SCIENCE },
  { name: 'Machine Learning', slug: 'machine-learning', category: SkillCategory.ARTIFICIAL_INTELLIGENCE },
  { name: 'Public Speaking', slug: 'public-speaking', category: SkillCategory.COMMUNICATION },
  { name: 'Digital Marketing', slug: 'digital-marketing', category: SkillCategory.MARKETING },
  { name: 'Video Editing', slug: 'video-editing', category: SkillCategory.VIDEO_EDITING },
  { name: 'Spanish', slug: 'spanish', category: SkillCategory.LANGUAGES },
];

async function main() {
  console.log('Seeding SkillSwap demonstration database...');

  const passwordHash = await bcrypt.hash('DemoPass123!', 12);

  // Upsert canonical skills
  const skillMap = new Map<string, string>();
  for (const s of DEMO_SKILLS) {
    const skill = await prisma.skill.upsert({
      where: { slug: s.slug },
      update: { name: s.name, category: s.category },
      create: s,
    });
    skillMap.set(s.slug, skill.id);
  }

  // Demonstration students (clearly marked as demo accounts)
  const demoUsers = [
    {
      email: 'demo.ananya@skillswap.edu',
      fullName: 'Ananya Sharma (Demo)',
      college: 'National Institute of Technology',
      course: 'B.Tech Computer Science',
      yearOfStudy: 3,
      bio: 'CS junior who loves building backend APIs in Python and wants to sharpen UI/UX craft in Figma.',
      availability: 'Weekday evenings & Saturday mornings',
      availabilitySlots: ['WEEKDAY_EVENING', 'WEEKEND_MORNING'],
      learningInterests: ['Design Systems', 'User Research', 'Prototyping'],
      skills: [
        { slug: 'python', type: SkillType.TEACH, proficiency: ProficiencyLevel.ADVANCED, description: 'Data structures, scripting, and FastAPI backends.' },
        { slug: 'node-js', type: SkillType.TEACH, proficiency: ProficiencyLevel.INTERMEDIATE, description: 'REST APIs with Express and PostgreSQL.' },
        { slug: 'ui-ux-design', type: SkillType.LEARN, proficiency: ProficiencyLevel.BEGINNER, description: 'Want to learn wireframing and user flows.' },
        { slug: 'figma', type: SkillType.LEARN, proficiency: ProficiencyLevel.BEGINNER, description: 'Component libraries and auto-layout.' },
      ],
    },
    {
      email: 'demo.lucas@skillswap.edu',
      fullName: 'Lucas Meyer (Demo)',
      college: 'State University of Design & Arts',
      course: 'B.Des Interaction Design',
      yearOfStudy: 2,
      bio: 'Product design student excited to trade Figma & UI/UX mentorship for Python automation skills.',
      availability: 'Tuesday/Thursday evenings & Weekends',
      availabilitySlots: ['WEEKDAY_EVENING', 'WEEKEND_AFTERNOON'],
      learningInterests: ['Python Scripting', 'Creative Coding', 'AI Tools'],
      skills: [
        { slug: 'ui-ux-design', type: SkillType.TEACH, proficiency: ProficiencyLevel.EXPERT, description: 'Design thinking, heuristics, and responsive systems.' },
        { slug: 'figma', type: SkillType.TEACH, proficiency: ProficiencyLevel.ADVANCED, description: 'Interactive prototypes and design tokens.' },
        { slug: 'python', type: SkillType.LEARN, proficiency: ProficiencyLevel.BEGINNER, description: 'Starting from basics and automation scripts.' },
        { slug: 'react-js', type: SkillType.LEARN, proficiency: ProficiencyLevel.BEGINNER, description: 'Turning designs into React components.' },
      ],
    },
    {
      email: 'demo.maya@skillswap.edu',
      fullName: 'Maya Patel (Demo)',
      college: 'Metro Business & Tech College',
      course: 'MBA Analytics & Marketing',
      yearOfStudy: 1,
      bio: 'Marketing strategist learning data visualization and SQL while mentoring peers on pitch decks and growth.',
      availability: 'Weekend mornings & afternoons',
      availabilitySlots: ['WEEKEND_MORNING', 'WEEKEND_AFTERNOON'],
      learningInterests: ['Data Storytelling', 'Machine Learning Basics'],
      skills: [
        { slug: 'digital-marketing', type: SkillType.TEACH, proficiency: ProficiencyLevel.ADVANCED, description: 'SEO, content funnels, and campaign analytics.' },
        { slug: 'public-speaking', type: SkillType.TEACH, proficiency: ProficiencyLevel.ADVANCED, description: 'Presentation structure and confident delivery.' },
        { slug: 'data-visualization', type: SkillType.LEARN, proficiency: ProficiencyLevel.BEGINNER, description: 'Dashboards and clean visual storytelling.' },
      ],
    },
  ];

  for (const demo of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: demo.email },
      update: {},
      create: {
        email: demo.email,
        passwordHash,
        emailVerified: true,
        profile: {
          create: {
            fullName: demo.fullName,
            college: demo.college,
            course: demo.course,
            yearOfStudy: demo.yearOfStudy,
            bio: demo.bio,
            availability: demo.availability,
            availabilitySlots: demo.availabilitySlots,
            learningInterests: demo.learningInterests,
            profileCompletion: 90,
          },
        },
      },
    });

    for (const sk of demo.skills) {
      const skillId = skillMap.get(sk.slug);
      if (!skillId) continue;

      await prisma.userSkill.upsert({
        where: {
          userId_skillId_type: {
            userId: user.id,
            skillId,
            type: sk.type,
          },
        },
        update: {
          proficiency: sk.proficiency,
          description: sk.description,
        },
        create: {
          userId: user.id,
          skillId,
          type: sk.type,
          proficiency: sk.proficiency,
          description: sk.description,
        },
      });
    }
  }

  console.log('Seed complete: 12 skills and 3 demonstration students ready.');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
