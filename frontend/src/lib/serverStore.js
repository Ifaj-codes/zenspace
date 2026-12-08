import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'zenspace_universal_jwt_secret_2026_secure';

const generateId = () => Math.random().toString(36).substring(2, 11) + Date.now().toString(36);

const getRelativeDate = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

const demoUserId = '664f1a2b3c4d5e6f7a8b9c01';
const hashedPassword = bcrypt.hashSync('password123', 10);

export const createStarterDataForUser = (userId) => ({
  tasks: [
    {
      _id: generateId(),
      userId,
      title: 'Complete Priority Project Milestone',
      description: 'Finish the core deliverable, review checklist items, and wrap up documentation.',
      priority: 'High',
      dueDate: getRelativeDate(0),
      status: 'pending',
      courseCode: 'Work',
      createdAt: new Date().toISOString(),
    },
    {
      _id: generateId(),
      userId,
      title: '30-Min Deep Reading & Concept Review',
      description: 'Summarize key concepts into 3 concise takeaways in your Study Notebook.',
      priority: 'High',
      dueDate: getRelativeDate(1),
      status: 'pending',
      courseCode: 'Study',
      createdAt: new Date().toISOString(),
    },
    {
      _id: generateId(),
      userId,
      title: 'Evening Walk & Hydration Check',
      description: 'Step away from screens for 20 minutes to reset focus energy.',
      priority: 'Medium',
      dueDate: getRelativeDate(0),
      status: 'pending',
      courseCode: 'Health',
      createdAt: new Date().toISOString(),
    },
    {
      _id: generateId(),
      userId,
      title: 'Organize Weekly Schedule & Priorities',
      description: 'Review upcoming deadlines and block deep-work slots on the calendar.',
      priority: 'Low',
      dueDate: getRelativeDate(-1),
      status: 'completed',
      courseCode: 'Personal',
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    },
  ],
  events: [
    {
      _id: generateId(),
      userId,
      title: 'Morning Deep Focus Block',
      description: 'Distraction-free sprint for your #1 priority task.',
      date: getRelativeDate(0),
      startTime: '10:00',
      endTime: '11:30',
      category: 'Focus',
      location: 'Quiet Desk',
      createdAt: new Date().toISOString(),
    },
    {
      _id: generateId(),
      userId,
      title: 'Afternoon Sync / Workshop',
      description: 'Collaborative review session and progress check-in.',
      date: getRelativeDate(0),
      startTime: '15:00',
      endTime: '16:00',
      category: 'Meeting',
      location: 'Main Room / Online',
      createdAt: new Date().toISOString(),
    },
    {
      _id: generateId(),
      userId,
      title: 'Midweek Skill Practice',
      description: 'Hands-on exercises and iterative problem solving.',
      date: getRelativeDate(2),
      startTime: '11:00',
      endTime: '12:30',
      category: 'Study',
      location: 'Library / Studio',
      createdAt: new Date().toISOString(),
    },
    {
      _id: generateId(),
      userId,
      title: 'Weekly Retrospective & Planning',
      description: 'Reflect on closed activity rings and plan next week goals.',
      date: getRelativeDate(4),
      startTime: '17:00',
      endTime: '18:00',
      category: 'Personal',
      location: 'Home Desk',
      createdAt: new Date().toISOString(),
    },
  ],
  notes: [
    {
      _id: generateId(),
      userId,
      title: 'Focus Sprint Protocol (Pomodoro + Tiny Habits)',
      content: `### How to Beat Procrastination\n\n- **2-Minute Rule**: Shrink the starting barrier until it feels effortless.\n- **25-Min Focus Sprint**: Pick one target, mute notifications, close the blue Focus Ring.\n- **Immediate Celebration**: Every completed task locks in momentum.\n\n> Consistency beats intensity over the long run.`,
      tags: ['Focus', 'Productivity', 'Habits'],
      isPinned: true,
      color: 'green',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: generateId(),
      userId,
      title: 'Weekly Priorities & Key Takeaways',
      content: `### Top 3 Outcomes This Week\n\n1. **Ship Priority Work**: Break large goals into 20-minute sprints.\n2. **Protect Energy Wave**: Schedule heavy thinking when mental readiness peaks.\n3. **Daily Shutdown**: Write tomorrow's #1 step before closing your laptop.`,
      tags: ['Planning', 'Study', 'Goals'],
      isPinned: true,
      color: 'blue',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
});

const starter = createStarterDataForUser(demoUserId);

// Global in-memory persistence for serverless runtime
let store = {
  users: [
    {
      _id: demoUserId,
      name: 'Alex Rivera',
      email: 'demo@zenspace.app',
      passwordHash: hashedPassword,
      role: 'Explorer',
      workspace: 'Personal & Study',
      createdAt: new Date().toISOString(),
    },
  ],
  tasks: starter.tasks,
  events: starter.events,
  notes: starter.notes,
};

export const serverStore = {
  getStore: () => store,
  createStarterDataForUser,
  verifyToken: (authHeader) => {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (e) {
      return null;
    }
  },
  signToken: (user) => {
    return jwt.sign(
      {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role || 'Explorer',
        workspace: user.workspace || 'Personal & Study',
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
  },
  generateId,
};
