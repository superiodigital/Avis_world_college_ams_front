import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { GraduationCap, ArrowLeft, FolderGit2, Search, X, ArrowRight, ScrollText, User } from "lucide-react";
import BreadcrumbBanner from "@/components/common/BreadcrumbBanner";
import { Button } from "@/components/ui/Button";
import { Tabs, TabItem } from "@/components/ui/Tabs";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { toast } from "@/components/common/ToastMessage";
import { safeStorage } from "@/lib/security";
import { dashboardContainerVariants, dashboardSectionVariants } from "@/components/animations/transitions";
import { CollegeStudent } from "./types";
import { initialStudentsData } from "./data/collegeTabData";
import { defaultStudentProfile, StudentDriveLink } from "./data/defaultStudentProfile";
import {
  StudentProfileHeader,
  AddGoogleDriveLinkModal,
  EditStudentModal,
  StudentDocumentsTab,
  StudentContractsTab,
  ProgressiveCourseModal,
  StudentOverviewDossierCard,
} from "./components/student-profile";

const STORAGE_KEY = "ams_college_students_list";

type TabViewId = "student-information" | "documents" | "contracts";

export const StudentProfilePage: React.FC = () => {
  const params = useParams();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  // Active view tab state
  const [activeTab, setActiveTab] = useState<TabViewId>("student-information");

  // Profile Search Query state & input ref
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Combine parameter segments in case studentId contains slashes (e.g. ATCG624/09/001)
  const routeStudentId = useMemo(() => {
    const rawId = params.studentId || "";
    const splat = params["*"] || "";
    if (splat) {
      return `${rawId}/${splat}`;
    }
    return rawId;
  }, [params]);

  // Load students list from persistent storage
  const [studentsList, setStudentsList] = useState<CollegeStudent[]>(() => {
    return safeStorage.getItem<CollegeStudent[]>(STORAGE_KEY, initialStudentsData);
  });

  // Find targeted student or default to standard student profile
  const matchedStudent = useMemo(() => {
    if (!routeStudentId) return defaultStudentProfile;
    const lowerTarget = routeStudentId.toLowerCase().trim();
    const decodedTarget = decodeURIComponent(routeStudentId).toLowerCase().trim();

    const found = studentsList.find((s) => {
      const sId = (s.studentId || "").toLowerCase().trim();
      const dbId = (s.id || "").toLowerCase().trim();
      return sId === lowerTarget || sId === decodedTarget || dbId === lowerTarget || dbId === decodedTarget;
    });

    if (found) return found;

    // Fallback: check if target matches default student
    if (lowerTarget.includes("atcg624") || lowerTarget.includes("misriya") || decodedTarget.includes("atcg624")) {
      return defaultStudentProfile;
    }

    return defaultStudentProfile;
  }, [studentsList, routeStudentId]);

  // Active student state
  const [currentStudent, setCurrentStudent] = useState<CollegeStudent>(matchedStudent);

  // Sync state if matched student changes externally
  useEffect(() => {
    if (matchedStudent) {
      setCurrentStudent(matchedStudent);
    }
  }, [matchedStudent]);

  // Modal visibility states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isAddDriveLinkModalOpen, setIsAddDriveLinkModalOpen] = useState(false);
  const [isProgressiveCourseModalOpen, setIsProgressiveCourseModalOpen] = useState(false);

  // Helper to persist student changes to storage
  const persistStudent = useCallback(
    (updated: CollegeStudent) => {
      setCurrentStudent(updated);

      const existsInList = studentsList.some((s) => s.id === updated.id || s.studentId === updated.studentId);

      let newList: CollegeStudent[];
      if (existsInList) {
        newList = studentsList.map((s) => (s.id === updated.id || s.studentId === updated.studentId ? updated : s));
      } else {
        newList = [updated, ...studentsList];
      }

      setStudentsList(newList);
      safeStorage.setItem(STORAGE_KEY, newList);
      window.dispatchEvent(new Event("ams_students_updated"));
    },
    [studentsList],
  );

  // Status Change Handler
  const handleStatusChange = (newStatus: string) => {
    const updated: CollegeStudent = {
      ...currentStudent,
      status: newStatus,
      editedAt: new Date().toLocaleString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
    persistStudent(updated);
    toast.success(`Student status changed to "${newStatus}"`);
  };

  // Progressive Course Type Change Handler
  const handleSaveProgressiveCourse = (newCourseType: string) => {
    const updated: CollegeStudent = {
      ...currentStudent,
      courseType: newCourseType,
      editedAt: new Date().toLocaleString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
    persistStudent(updated);
    setIsProgressiveCourseModalOpen(false);
    toast.success(`Course type updated to "${newCourseType}"`);
  };

  // Avatar Image Change Handler
  const handleAvatarChange = (newUrl: string) => {
    const updated: CollegeStudent = {
      ...currentStudent,
      avatar: newUrl,
      editedAt: new Date().toLocaleString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
    persistStudent(updated);
  };

  // Delete Student Handler
  const handleConfirmDelete = () => {
    const filteredList = studentsList.filter((s) => s.id !== currentStudent.id && s.studentId !== currentStudent.studentId);
    setStudentsList(filteredList);
    safeStorage.setItem(STORAGE_KEY, filteredList);
    window.dispatchEvent(new Event("ams_students_updated"));
    setIsDeleteModalOpen(false);
    toast.success(`Student "${currentStudent.name}" (${currentStudent.studentId}) was deleted`);
    navigate("/college");
  };

  // Add Google Drive Link Handler
  const handleAddDriveLink = (newLink: { title: string; url: string; category?: string }) => {
    const links = currentStudent.googleDriveLinks || [];
    const createdLink: StudentDriveLink = {
      id: `gdrive-${Date.now()}`,
      title: newLink.title,
      url: newLink.url,
      category: newLink.category || "General",
      addedDate: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };
    const updated: CollegeStudent = {
      ...currentStudent,
      googleDriveLinks: [...links, createdLink],
      editedAt: new Date().toLocaleString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
    persistStudent(updated);
  };

  // Remove Google Drive Link Handler
  const handleRemoveDriveLink = (linkId: string) => {
    const links = currentStudent.googleDriveLinks || [];
    const updated: CollegeStudent = {
      ...currentStudent,
      googleDriveLinks: links.filter((l) => l.id !== linkId),
    };
    persistStudent(updated);
    toast.info("Google Drive link removed");
  };

  const driveLinksCount = (currentStudent.googleDriveLinks || []).length;

  const tabOptions: TabItem<TabViewId>[] = [
    { id: "student-information", label: "Student Information", icon: User },
    {
      id: "documents",
      label: "Documents",
      icon: FolderGit2,
      badge: driveLinksCount > 0 ? driveLinksCount : undefined,
      badgeVariant: "brand",
    },
    { id: "contracts", label: "Contracts & Letters", icon: ScrollText },
  ];

  // Keyboard shortcut "/" to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const displayedDriveLinks = useMemo(() => {
    const links = currentStudent.googleDriveLinks || [];
    if (!searchQuery.trim()) return links;
    const q = searchQuery.toLowerCase().trim();
    return links.filter(
      (l) => l.title.toLowerCase().includes(q) || (l.category && l.category.toLowerCase().includes(q)) || l.url.toLowerCase().includes(q),
    );
  }, [currentStudent.googleDriveLinks, searchQuery]);

  // Matching other students in the registry for quick navigation
  const otherStudentMatches = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return [];
    const q = searchQuery.toLowerCase().trim();
    return studentsList.filter((s) => {
      const nameMatches = s.name.toLowerCase().includes(q);
      const idMatches = (s.studentId || "").toLowerCase().includes(q);
      const courseMatches = (s.course || "").toLowerCase().includes(q);
      return (nameMatches || idMatches || courseMatches) && s.id !== currentStudent.id && s.studentId !== currentStudent.studentId;
    });
  }, [studentsList, searchQuery, currentStudent]);

  const totalMatchingFields = displayedDriveLinks.length;

  const containerVariants = shouldReduceMotion ? { hidden: { opacity: 1 }, visible: { opacity: 1 } } : dashboardContainerVariants;
  const sectionVariants = shouldReduceMotion ? { hidden: { opacity: 1 }, visible: { opacity: 1 } } : dashboardSectionVariants;
  const iosTabContentVariants = shouldReduceMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.15 },
      }
    : {
        initial: { opacity: 0, y: 10, scale: 0.995 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: -8, scale: 0.995 },
        transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] },
      };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="relative mx-auto w-full space-y-4 pb-12 pt-1"
    >
      {/* 1. Breadcrumb Banner with Navigation & Primary Action Buttons */}
      <motion.div variants={sectionVariants}>
        <BreadcrumbBanner
          title={currentStudent.name}
          items={[{ name: "College", path: "/college" }, { name: currentStudent.name }]}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/college")}
                className="h-8.5 shadow-2xs rounded-xl border-brand-border bg-white px-3 text-xs font-semibold text-text-secondary transition-all hover:bg-brand-bg hover:text-text-primary"
              >
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Back to Students
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsProgressiveCourseModalOpen(true)}
                className="h-8.5 shadow-2xs rounded-xl bg-burgundy-primary px-3.5 text-xs font-semibold text-white transition-all hover:bg-burgundy-dark"
              >
                <GraduationCap className="mr-1.5 h-3.5 w-3.5" />
                Progressive Course
              </Button>
            </div>
          }
        />
      </motion.div>

      {/* 2. Hero Profile Header (Campus Banner, High-Contrast Title, Avatar, Status Selector, Contacts & 3 KPI Cards) */}
      <motion.div
        variants={sectionVariants}
        className="relative"
      >
        <StudentProfileHeader
          student={currentStudent}
          onStatusChange={handleStatusChange}
          onEditClick={() => setIsEditModalOpen(true)}
          onDeleteClick={() => setIsDeleteModalOpen(true)}
          onAvatarChange={handleAvatarChange}
        />
      </motion.div>

      {/* 3. Full-Width Folder Tab Navigation Bar & Viewing Section / Search Bar */}
      <motion.div
        variants={sectionVariants}
        className="relative z-20 space-y-3"
      >
        {/* Top: Full-Width Folder Tabs */}
        <Tabs<TabViewId>
          items={tabOptions}
          value={activeTab}
          onChange={(tabId) => setActiveTab(tabId)}
          persistTabState={false}
          ariaLabel="Student Profile Sections"
          layoutId="studentProfileTabActivePill"
          variant="folder"
          align="equal"
          equalWidth
          fullWidth
          hideScrollArrows
        />

        {/* Bottom: Viewing Section Label + Search Capsule */}
        <div className="shadow-xs flex flex-col gap-2 rounded-2xl border border-brand-border bg-white px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
          {/* Left: Viewing Section Indicator */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-text-muted">Viewing Section:</span>
            <span className="font-bold text-text-primary">{tabOptions.find((t) => t.id === activeTab)?.label}</span>
          </div>

          {/* Right: Premium Unified Search Capsule */}
          <div className="relative flex w-full items-center sm:w-auto sm:shrink-0">
            <div className="shadow-2xs group relative flex w-full items-center rounded-xl border border-brand-border/80 bg-brand-bg/50 p-1 transition-all duration-200 focus-within:border-burgundy-primary/60 focus-within:bg-white focus-within:ring-2 focus-within:ring-burgundy-primary/10 hover:border-brand-border hover:bg-white md:w-auto">
              <Search className="ml-2 h-3.5 w-3.5 shrink-0 text-text-muted transition-colors group-focus-within:text-burgundy-primary" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search profile details..."
                className="h-7 w-full min-w-0 flex-1 bg-transparent px-2.5 text-xs font-medium text-text-primary placeholder:text-text-muted focus:outline-none sm:w-44 md:w-52 lg:w-60"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mr-1 shrink-0 rounded-md p-1 text-text-muted transition-colors hover:bg-brand-bg hover:text-text-primary"
                  title="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : (
                <kbd className="mr-1.5 hidden rounded border border-brand-border bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-text-muted sm:inline-block">
                  /
                </kbd>
              )}
              <button
                type="button"
                onClick={() => searchInputRef.current?.focus()}
                className="shadow-2xs inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-burgundy-primary px-3 py-1 text-xs font-semibold text-white transition-all hover:bg-burgundy-dark active:scale-95"
              >
                <span>Search</span>
              </button>
            </div>

            {/* Registry Student Matches Dropdown */}
            {otherStudentMatches.length > 0 && searchQuery.trim() && (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 w-full rounded-2xl border border-brand-border bg-white p-2.5 shadow-dropdown sm:left-auto sm:right-0 sm:w-80">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  Matching Students in Registry ({otherStudentMatches.length})
                </div>
                <div className="mt-1 max-h-56 space-y-1 overflow-y-auto">
                  {otherStudentMatches.slice(0, 5).map((st) => (
                    <button
                      key={st.id || st.studentId}
                      type="button"
                      onClick={() => {
                        navigate(`/college/students/${st.studentId || st.id}`);
                        setSearchQuery("");
                      }}
                      className="flex w-full items-center justify-between rounded-xl p-2 text-left transition-colors hover:bg-brand-bg"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-burgundy-primary/10 text-xs font-bold text-burgundy-primary">
                          {st.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-text-primary">{st.name}</div>
                          <div className="font-mono text-[10px] text-text-muted">
                            {st.studentId} • {st.courseCode || st.course}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="h-3 w-3 text-text-muted" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Search Filter Active Feedback Banner */}
        {searchQuery.trim() && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2.5 flex flex-col gap-2 rounded-xl border border-brand-border bg-brand-bg/60 px-4 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-burgundy-primary" />
              <span className="leading-snug text-text-secondary">
                Search results for <strong className="text-text-primary">&ldquo;{searchQuery}&rdquo;</strong>:{" "}
                <span className="font-bold text-burgundy-primary">{totalMatchingFields}</span> matching items found across profile details.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="shrink-0 self-end font-semibold text-burgundy-primary hover:underline sm:self-auto"
            >
              Clear Search
            </button>
          </motion.div>
        )}
      </motion.div>

      {/* 4. Tab Views Content */}
      <AnimatePresence mode="wait">
        {/* Tab 1: student-information (Comprehensive Dossier View) */}
        {activeTab === "student-information" && (
          <motion.div
            key="student-information"
            variants={iosTabContentVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative z-10"
          >
            <StudentOverviewDossierCard
              student={currentStudent}
              searchQuery={searchQuery}
            />
          </motion.div>
        )}

        {/* Tab 2: DOCUMENTS & GOOGLE DRIVE TAB */}
        {activeTab === "documents" && (
          <motion.div
            key="documents"
            variants={iosTabContentVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <StudentDocumentsTab
              student={currentStudent}
              onAddClick={() => setIsAddDriveLinkModalOpen(true)}
              onRemoveLink={handleRemoveDriveLink}
            />
          </motion.div>
        )}

        {/* Tab 7: CONTRACTS & OFFICIAL LETTERS TAB */}
        {activeTab === "contracts" && (
          <motion.div
            key="contracts"
            variants={iosTabContentVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <StudentContractsTab student={currentStudent} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. Edit Student Modal */}
      {isEditModalOpen && (
        <EditStudentModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          student={currentStudent}
          onSave={persistStudent}
        />
      )}

      {/* 6. Delete Student Modal */}
      {isDeleteModalOpen && (
        <DeleteModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleConfirmDelete}
          title="Delete Student"
          description={`Are you sure you want to permanently delete the profile for ${currentStudent.name}? This will remove all academic history, attached links, and records.`}
          confirmText="Yes, Delete Student"
          itemPreview={
            <div className="rounded-xl border border-brand-border bg-white p-3 text-left">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy-primary/10 text-sm font-bold text-burgundy-primary">
                  {currentStudent.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="text-xs font-bold text-text-primary">{currentStudent.name}</div>
                  <div className="font-mono text-[11px] text-text-muted">
                    {currentStudent.studentId} • {currentStudent.course}
                  </div>
                </div>
              </div>
            </div>
          }
        />
      )}

      {/* 7. Add Google Drive Link Modal */}
      {isAddDriveLinkModalOpen && (
        <AddGoogleDriveLinkModal
          isOpen={isAddDriveLinkModalOpen}
          onClose={() => setIsAddDriveLinkModalOpen(false)}
          onAddLink={handleAddDriveLink}
        />
      )}

      {/* 8. Progressive Course Modal */}
      {isProgressiveCourseModalOpen && (
        <ProgressiveCourseModal
          isOpen={isProgressiveCourseModalOpen}
          onClose={() => setIsProgressiveCourseModalOpen(false)}
          currentCourseType={currentStudent.courseType || "Higher Diploma"}
          studentName={currentStudent.name}
          onSave={handleSaveProgressiveCourse}
        />
      )}
    </motion.div>
  );
};

export default StudentProfilePage;
