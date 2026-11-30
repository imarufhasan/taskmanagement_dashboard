export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://task-manager-api-p4jk.onrender.com/api";

export interface TaskItem {
  _id: string;
  title: string;
  description?: string;
  status: "pending" | "todo" | "in-progress" | "in-review" | "completed" | "cancelled" | "blocked";
  priority: "low" | "medium" | "high" | "urgent";
  category?: string;
  tags?: string[];
  dueDate?: string;
  createdAt?: string;
  updatedAt?: string;
  assignedTo?: {
    _id: string;
    name: string;
    email: string;
  } | null;
  createdBy?: {
    _id: string;
    name: string;
    email: string;
  } | null;
}

export interface TaskStatistics {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  urgentPriorityTasks: number;
  highPriorityTasks: number;
  mediumPriorityTasks: number;
  lowPriorityTasks: number;
  completionRate: number;
}

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  role: string;
}

// Initial static sample data for SSR and static pre-rendering
export const INITIAL_MOCK_TASKS: TaskItem[] = [
  {
    _id: "demo-task-1",
    title: "Implement Task Management Web Dashboard",
    description: "Design and implement full Next.js dashboard with statistics, charts, and task management.",
    status: "completed",
    priority: "urgent",
    category: "Development",
    tags: ["Frontend", "Next.js", "Dashboard"],
    dueDate: "2026-12-05",
    createdAt: "2026-11-28",
  },
  {
    _id: "demo-task-2",
    title: "Connect REST API to Flutter Mobile App",
    description: "Verify authentication token interceptor and task sync across mobile clients.",
    status: "completed",
    priority: "high",
    category: "Mobile",
    tags: ["Flutter", "API"],
    dueDate: "2026-12-06",
    createdAt: "2026-11-28",
  },
  {
    _id: "demo-task-3",
    title: "Database Indexing & Query Optimization",
    description: "Optimize MongoDB indexes for task filtering and statistics aggregation pipeline.",
    status: "in-progress",
    priority: "high",
    category: "Backend",
    tags: ["MongoDB", "Performance"],
    dueDate: "2026-12-08",
    createdAt: "2026-11-29",
  },
  {
    _id: "demo-task-4",
    title: "Set up CI/CD Deployment Pipeline",
    description: "Automate build verification and automated container deployment to Render/Vercel.",
    status: "pending",
    priority: "medium",
    category: "DevOps",
    tags: ["CI/CD", "Docker"],
    dueDate: "2026-12-10",
    createdAt: "2026-11-29",
  },
  {
    _id: "demo-task-5",
    title: "Write End-to-End Test Suite",
    description: "Cover core authentication, status transitions, and role-based permissions.",
    status: "pending",
    priority: "low",
    category: "QA",
    tags: ["Testing", "Jest"],
    dueDate: "2026-11-25", // overdue compared to 2026-11-30
    createdAt: "2026-11-20",
  },
];

export function calculateMockStats(tasks: TaskItem[], referenceDate?: string): TaskStatistics {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const inProgressTasks = tasks.filter((t) => t.status === "in-progress" || t.status === "in-review").length;
  const pendingTasks = tasks.filter((t) => t.status === "pending" || t.status === "todo").length;
  
  const ref = referenceDate || "2026-11-30";
  const overdueTasks = tasks.filter(
    (t) => t.dueDate && t.dueDate.split("T")[0] < ref && t.status !== "completed" && t.status !== "cancelled"
  ).length;

  const urgentPriorityTasks = tasks.filter((t) => t.priority === "urgent").length;
  const highPriorityTasks = tasks.filter((t) => t.priority === "high").length;
  const mediumPriorityTasks = tasks.filter((t) => t.priority === "medium").length;
  const lowPriorityTasks = tasks.filter((t) => t.priority === "low").length;

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    pendingTasks,
    overdueTasks,
    urgentPriorityTasks,
    highPriorityTasks,
    mediumPriorityTasks,
    lowPriorityTasks,
    completionRate,
  };
}
