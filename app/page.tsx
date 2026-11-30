"use client";

import React, { useState, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Search,
  Filter,
  Trash2,
  Edit2,
  Calendar,
  Layers,
  BarChart3,
  Activity,
  Sun,
  Moon,
  Sparkles,
  RefreshCw,
  Tag,
  Check,
  X,
  ShieldCheck,
  FolderKanban,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TaskItem,
  TaskStatistics,
  INITIAL_MOCK_TASKS,
  calculateMockStats,
  API_BASE_URL,
} from "@/lib/api";

const PRIORITY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  urgent: { bg: "bg-red-500/15 dark:bg-red-950/40", text: "text-red-700 dark:text-red-400", border: "border-red-300 dark:border-red-800" },
  high: { bg: "bg-orange-500/15 dark:bg-orange-950/40", text: "text-orange-700 dark:text-orange-400", border: "border-orange-300 dark:border-orange-800" },
  medium: { bg: "bg-blue-500/15 dark:bg-blue-950/40", text: "text-blue-700 dark:text-blue-400", border: "border-blue-300 dark:border-blue-800" },
  low: { bg: "bg-zinc-500/15 dark:bg-zinc-800/60", text: "text-zinc-700 dark:text-zinc-300", border: "border-zinc-300 dark:border-zinc-700" },
};

const STATUS_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  completed: { label: "Completed", bg: "bg-emerald-500/15 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-400" },
  "in-progress": { label: "In Progress", bg: "bg-amber-500/15 dark:bg-amber-950/40", text: "text-amber-700 dark:text-amber-400" },
  "in-review": { label: "In Review", bg: "bg-purple-500/15 dark:bg-purple-950/40", text: "text-purple-700 dark:text-purple-400" },
  pending: { label: "Pending", bg: "bg-sky-500/15 dark:bg-sky-950/40", text: "text-sky-700 dark:text-sky-400" },
  todo: { label: "To Do", bg: "bg-sky-500/15 dark:bg-sky-950/40", text: "text-sky-700 dark:text-sky-400" },
  cancelled: { label: "Cancelled", bg: "bg-rose-500/15 dark:bg-rose-950/40", text: "text-rose-700 dark:text-rose-400" },
};

const emptySubscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function getTodaySnapshot() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function useToday() {
  return useSyncExternalStore(
    emptySubscribe,
    getTodaySnapshot,
    () => "2026-11-30"
  );
}

export default function DashboardPage() {
  const mounted = useIsClient();
  const today = useToday();
  const [isDark, setIsDark] = useState(false);
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_MOCK_TASKS);
  const [activeTab, setActiveTab] = useState<"all" | "pending" | "in-progress" | "completed" | "overdue">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  // Form State
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formPriority, setFormPriority] = useState<TaskItem["priority"]>("medium");
  const [formStatus, setFormStatus] = useState<TaskItem["status"]>("pending");
  const [formCategory, setFormCategory] = useState("Development");
  const [formDueDate, setFormDueDate] = useState("");
  const [formTags, setFormTags] = useState("");

  // Hydrate client state safely on mount
  useEffect(() => {
    const savedDark = localStorage.getItem("task_theme_dark") === "true";
    if (savedDark) {
      document.documentElement.classList.add("dark");
      requestAnimationFrame(() => setIsDark(true));
    }

    const savedTasks = localStorage.getItem("task_dashboard_items");
    if (savedTasks) {
      try {
        const parsed = JSON.parse(savedTasks);
        if (Array.isArray(parsed) && parsed.length > 0) {
          requestAnimationFrame(() => setTasks(parsed));
        }
      } catch {
        // use default
      }
    }
  }, []);

  const saveTasks = (newTasks: TaskItem[]) => {
    setTasks(newTasks);
    if (typeof window !== "undefined") {
      localStorage.setItem("task_dashboard_items", JSON.stringify(newTasks));
    }
  };

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("task_theme_dark", String(nextDark));
  };

  // Stats
  const stats: TaskStatistics = useMemo(() => {
    return calculateMockStats(tasks, today);
  }, [tasks, today]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      // Tab filter
      if (activeTab === "pending" && t.status !== "pending" && t.status !== "todo") return false;
      if (activeTab === "in-progress" && t.status !== "in-progress" && t.status !== "in-review") return false;
      if (activeTab === "completed" && t.status !== "completed") return false;
      if (activeTab === "overdue") {
        if (!t.dueDate || t.dueDate.split("T")[0] >= today || t.status === "completed" || t.status === "cancelled") {
          return false;
        }
      }

      // Priority filter
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = t.title.toLowerCase().includes(q);
        const matchesDesc = (t.description || "").toLowerCase().includes(q);
        const matchesCategory = (t.category || "").toLowerCase().includes(q);
        const matchesTag = (t.tags || []).some((tag) => tag.toLowerCase().includes(q));
        if (!matchesTitle && !matchesDesc && !matchesCategory && !matchesTag) return false;
      }

      return true;
    });
  }, [tasks, activeTab, priorityFilter, searchQuery, today]);

  // Chart data
  const statusChartData = useMemo(() => {
    return [
      { name: "Completed", count: stats.completedTasks, color: "#10b981" },
      { name: "In Progress", count: stats.inProgressTasks, color: "#f59e0b" },
      { name: "Pending", count: stats.pendingTasks, color: "#0ea5e9" },
      { name: "Overdue", count: stats.overdueTasks, color: "#ef4444" },
    ];
  }, [stats]);

  const priorityChartData = useMemo(() => {
    return [
      { name: "Urgent", count: stats.urgentPriorityTasks, fill: "#ef4444" },
      { name: "High", count: stats.highPriorityTasks, fill: "#f97316" },
      { name: "Medium", count: stats.mediumPriorityTasks, fill: "#3b82f6" },
      { name: "Low", count: stats.lowPriorityTasks, fill: "#71717a" },
    ];
  }, [stats]);

  // Handlers
  const handleToggleTaskStatus = (id: string) => {
    const updated = tasks.map((t) => {
      if (t._id === id) {
        const nextStatus = t.status === "completed" ? "pending" : "completed";
        return { ...t, status: nextStatus as TaskItem["status"] };
      }
      return t;
    });
    saveTasks(updated);
  };

  const handleDeleteTask = (id: string) => {
    if (confirm("Are you sure you want to delete this task?")) {
      const updated = tasks.filter((t) => t._id !== id);
      saveTasks(updated);
    }
  };

  const handleOpenModal = (task?: TaskItem) => {
    if (task) {
      setEditingTask(task);
      setFormTitle(task.title);
      setFormDescription(task.description || "");
      setFormPriority(task.priority);
      setFormStatus(task.status);
      setFormCategory(task.category || "General");
      setFormDueDate(task.dueDate ? task.dueDate.split("T")[0] : "");
      setFormTags((task.tags || []).join(", "));
    } else {
      setEditingTask(null);
      setFormTitle("");
      setFormDescription("");
      setFormPriority("medium");
      setFormStatus("pending");
      setFormCategory("General");
      setFormDueDate("2026-12-15");
      setFormTags("");
    }
    setIsModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const parsedTags = formTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (editingTask) {
      const updated = tasks.map((t) => {
        if (t._id === editingTask._id) {
          return {
            ...t,
            title: formTitle.trim(),
            description: formDescription.trim(),
            priority: formPriority,
            status: formStatus,
            category: formCategory.trim(),
            dueDate: formDueDate ? formDueDate : undefined,
            tags: parsedTags,
            updatedAt: new Date().toISOString(),
          };
        }
        return t;
      });
      saveTasks(updated);
    } else {
      const newTask: TaskItem = {
        _id: `task-${Date.now()}`,
        title: formTitle.trim(),
        description: formDescription.trim(),
        priority: formPriority,
        status: formStatus,
        category: formCategory.trim(),
        dueDate: formDueDate ? formDueDate : undefined,
        tags: parsedTags,
        createdAt: new Date().toISOString(),
      };
      saveTasks([newTask, ...tasks]);
    }

    setIsModalOpen(false);
  };

  const handleResetToDefault = () => {
    if (confirm("Reset tasks to default sample data?")) {
      saveTasks(INITIAL_MOCK_TASKS);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col transition-colors">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <FolderKanban className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
                  Task Me
                </span>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  Dashboard
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:block">
                Unified Task Management & Productivity Analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleResetToDefault}
              title="Reset Sample Data"
              className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              onClick={toggleTheme}
              title="Toggle Theme"
              className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="h-4 w-[1px] bg-zinc-200 dark:bg-zinc-800 hidden sm:block" />
            <button
              onClick={() => handleOpenModal()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm shadow-sm transition-all hover:shadow-indigo-500/25 cursor-pointer active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>New Task</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-8">
        {/* Welcome & Overview Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Overview & Performance</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Track your team sprint velocity, pending items, and task completion metrics.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Production Ready API
            </span>
            <span className="hidden sm:inline-block">API: {API_BASE_URL}</span>
          </div>
        </div>

        {/* Overdue Alert banner if any */}
        {mounted && stats.overdueTasks > 0 && (
          <div className="rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/20 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-semibold text-sm text-red-800 dark:text-red-300">
                  Attention Required: {stats.overdueTasks} Overdue Task{stats.overdueTasks > 1 ? "s" : ""}
                </h4>
                <p className="text-xs text-red-600 dark:text-red-400">
                  Some tasks have crossed their scheduled due dates. Review and update their status.
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab("overdue")}
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition"
            >
              Filter Overdue
            </button>
          </div>
        )}

        {/* 4 KPI Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Tasks */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-xs relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Total Tasks
              </span>
              <div className="h-8 w-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Layers className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight">{stats.totalTasks}</span>
              <span className="text-xs font-medium text-zinc-500">assigned</span>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <Activity className="h-3.5 w-3.5 text-indigo-500" />
              <span>Full backlog count</span>
            </div>
          </div>

          {/* In Progress */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-xs relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                In Progress
              </span>
              <div className="h-8 w-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-amber-600 dark:text-amber-400">
                {stats.inProgressTasks}
              </span>
              <span className="text-xs font-medium text-zinc-500">active</span>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span>Under active development</span>
            </div>
          </div>

          {/* Completed */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-xs relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Completed
              </span>
              <div className="h-8 w-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400">
                {stats.completedTasks}
              </span>
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 font-semibold">
                ({stats.completionRate}%)
              </span>
            </div>
            <div className="mt-4 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${stats.completionRate}%` }}
              />
            </div>
          </div>

          {/* Pending / Overdue */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-xs relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Pending & Overdue
              </span>
              <div className="h-8 w-8 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4 text-rose-500" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight text-sky-600 dark:text-sky-400">
                {stats.pendingTasks}
              </span>
              <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {stats.overdueTasks > 0 ? `(${stats.overdueTasks} overdue)` : "(0 overdue)"}
              </span>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <Sparkles className="h-3.5 w-3.5 text-sky-500" />
              <span>Upcoming deliverables</span>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Status Breakdown Bar Chart */}
          <div className="lg:col-span-2 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base">Task Status Breakdown</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Distribution of tasks across pipeline states
                </p>
              </div>
              <BarChart3 className="h-4 w-4 text-zinc-400" />
            </div>

            <div className="h-64 w-full flex items-center justify-center">
              {mounted ? (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={statusChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? "#18181b" : "#ffffff",
                        borderColor: isDark ? "#27272a" : "#e4e4e7",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: isDark ? "#ffffff" : "#000000",
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {statusChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full bg-zinc-100 dark:bg-zinc-800/40 rounded-xl animate-pulse" />
              )}
            </div>
          </div>

          {/* Priority Pie Distribution */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-base">Priority Distribution</h3>
                <ShieldCheck className="h-4 w-4 text-zinc-400" />
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Ratio of tasks by urgency level
              </p>
            </div>

            <div className="h-48 w-full my-auto flex items-center justify-center">
              {mounted ? (
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={priorityChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={4}
                      dataKey="count"
                    >
                      {priorityChartData.map((entry, index) => (
                        <Cell key={`pie-cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? "#18181b" : "#ffffff",
                        borderColor: isDark ? "#27272a" : "#e4e4e7",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-32 w-32 rounded-full border-4 border-zinc-200 dark:border-zinc-800 animate-pulse" />
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-zinc-100 dark:border-zinc-800">
              {priorityChartData.map((p) => (
                <div key={p.name} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.fill }} />
                  <span className="text-zinc-600 dark:text-zinc-400">{p.name}:</span>
                  <span className="font-semibold">{p.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Task Management Section */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden">
          {/* Controls Bar */}
          <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">Tasks & Workflows</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Manage, filter, search, and update state of active tasks
                </p>
              </div>

              {/* Search input & Priority filter */}
              <div className="flex items-center gap-2.5">
                <div className="relative w-full sm:w-64">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tasks or tags..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <Filter className="h-4 w-4 text-zinc-400 hidden sm:block" />
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="py-1.5 px-2.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="all">All Priorities</option>
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Status Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-zinc-100 dark:border-zinc-800/60">
              {[
                { id: "all", label: "All Tasks", count: tasks.length },
                { id: "pending", label: "Pending", count: stats.pendingTasks },
                { id: "in-progress", label: "In Progress", count: stats.inProgressTasks },
                { id: "completed", label: "Completed", count: stats.completedTasks },
                { id: "overdue", label: "Overdue", count: stats.overdueTasks },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id
                      ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 shadow-xs"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      activeTab === tab.id
                        ? "bg-zinc-700 text-white dark:bg-zinc-200 dark:text-zinc-900"
                        : "bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Tasks List Table */}
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {filteredTasks.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="h-12 w-12 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mx-auto text-zinc-400">
                  <FolderKanban className="h-6 w-6" />
                </div>
                <h4 className="font-semibold text-sm">No tasks found</h4>
                <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                  No tasks matched your current filter or search query. Try clearing filters or create a new task.
                </p>
                <button
                  onClick={() => handleOpenModal()}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Task
                </button>
              </div>
            ) : (
              filteredTasks.map((task) => {
                const isCompleted = task.status === "completed";
                const isOverdue = Boolean(
                  task.dueDate &&
                  task.dueDate.split("T")[0] < today &&
                  task.status !== "completed" &&
                  task.status !== "cancelled"
                );

                return (
                  <div
                    key={task._id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors group"
                  >
                    {/* Left: Checkbox + Title + Description */}
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      <button
                        onClick={() => handleToggleTaskStatus(task._id)}
                        className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                          isCompleted
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "border-zinc-300 dark:border-zinc-700 hover:border-indigo-500"
                        }`}
                      >
                        {isCompleted && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`font-semibold text-sm ${
                              isCompleted ? "line-through text-zinc-400 dark:text-zinc-500" : ""
                            }`}
                          >
                            {task.title}
                          </span>

                          {/* Priority badge */}
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                              PRIORITY_COLORS[task.priority]?.bg || ""
                            } ${PRIORITY_COLORS[task.priority]?.text || ""} ${
                              PRIORITY_COLORS[task.priority]?.border || ""
                            }`}
                          >
                            {task.priority}
                          </span>

                          {/* Status badge */}
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                              STATUS_BADGES[task.status]?.bg || "bg-zinc-100 text-zinc-700"
                            } ${STATUS_BADGES[task.status]?.text || ""}`}
                          >
                            {STATUS_BADGES[task.status]?.label || task.status}
                          </span>

                          {/* Category badge */}
                          {task.category && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                              {task.category}
                            </span>
                          )}
                        </div>

                        {task.description && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                            {task.description}
                          </p>
                        )}

                        {/* Tags */}
                        {task.tags && task.tags.length > 0 && (
                          <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                            {task.tags.map((tg) => (
                              <span
                                key={tg}
                                className="inline-flex items-center gap-1 text-[10px] text-zinc-500 dark:text-zinc-400"
                              >
                                <Tag className="h-2.5 w-2.5 opacity-60" />
                                #{tg}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Due Date & Actions */}
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-zinc-100 dark:border-zinc-800/60">
                      {task.dueDate && (
                        <div
                          className={`flex items-center gap-1.5 text-xs ${
                            isOverdue
                              ? "text-red-600 dark:text-red-400 font-semibold"
                              : "text-zinc-500 dark:text-zinc-400"
                          }`}
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          <span>
                            {task.dueDate.split("T")[0]}
                          </span>
                          {isOverdue && <span className="text-[10px] uppercase font-bold">(Overdue)</span>}
                        </div>
                      )}

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenModal(task)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                          title="Edit Task"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteTask(task._id)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                          title="Delete Task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* Task Modal (Create & Edit) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editingTask ? "Edit Task" : "Create New Task"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="p-6 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Design Landing Page Mockup"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Details, specifications, deliverables..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              {/* Priority & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as TaskItem["priority"])}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as TaskItem["status"])}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="in-review">In Review</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {/* Category & Due Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder="e.g. Design, DevOps"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="e.g. Frontend, Sprint-1, Urgent"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition active:scale-95"
                >
                  {editingTask ? "Save Changes" : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="w-full border-t border-zinc-200 dark:border-zinc-800 py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
        <p>Task Me Management Dashboard &bull; Connected to REST API</p>
      </footer>
    </div>
  );
}
