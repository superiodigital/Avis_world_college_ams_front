import React, { useMemo, useState } from "react";
import {
  User,
  Users,
  Hash,
  Calendar,
  Flag,
  MapPin,
  CreditCard,
  BookOpen,
  Mail,
  GraduationCap,
  Shield,
  Clock,
  Monitor,
  Phone,
  Smartphone,
  Heart,
  Bookmark,
  Building2,
  Briefcase,
  DollarSign,
  Check,
  Copy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/common/ToastMessage";
import { CollegeStudent } from "../../types";

export interface StudentOverviewDossierCardProps {
  student: CollegeStudent;
  searchQuery?: string;
}

interface OverviewField {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  isCopyable?: boolean;
  isMono?: boolean;
  valueClassName?: string;
}

/**
 * Computes age from DD/MM/YYYY or ISO date strings.
 */
function computeAge(dob?: string): string {
  if (!dob || dob.trim().toUpperCase() === "N/A") return "N/A";
  let parsed: Date | null = null;
  const ddmmyyyy = dob.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (ddmmyyyy) {
    const [, day, month, year] = ddmmyyyy;
    parsed = new Date(Number(year), Number(month) - 1, Number(day));
  } else {
    const fallback = new Date(dob);
    if (!isNaN(fallback.getTime())) parsed = fallback;
  }
  if (!parsed || isNaN(parsed.getTime())) return "N/A";

  const today = new Date();
  let age = today.getFullYear() - parsed.getFullYear();
  const monthDiff = today.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsed.getDate())) {
    age--;
  }
  return age >= 0 && age < 130 ? String(age) : "N/A";
}

function formatCurrency(val: number | string | undefined): string {
  if (val === undefined || val === null || val === "") return "$0.00";
  const num = typeof val === "number" ? val : parseFloat(String(val));
  if (isNaN(num)) return String(val);
  return new Intl.NumberFormat("en-SG", {
    style: "currency",
    currency: "SGD",
    minimumFractionDigits: 2,
  }).format(num);
}

interface SectionHeaderProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  badge?: React.ReactNode;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ icon: Icon, title, badge }) => (
  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-burgundy-primary/10 text-burgundy-primary ring-1 ring-burgundy-primary/15">
        <Icon className="h-4 w-4" />
      </div>
      <h2 className="text-[15px] font-bold tracking-tight text-text-primary">{title}</h2>
    </div>
    {badge}
  </div>
);

interface DossierFieldRowProps extends OverviewField {
  copiedLabel: string | null;
  onCopy: (value: string, label: string) => void;
  className?: string;
}

const DossierFieldRow: React.FC<DossierFieldRowProps> = ({
  label,
  value,
  icon: Icon,
  isCopyable,
  isMono,
  valueClassName,
  copiedLabel,
  onCopy,
  className,
}) => {
  const isNA = !value || value.trim().toUpperCase() === "N/A";
  const isCopied = copiedLabel === label;

  return (
    <div
      className={cn(
        "shadow-2xs hover:shadow-xs group flex min-w-0 items-center gap-3 rounded-xl border border-brand-border/70 bg-white px-3.5 py-3 transition-all hover:border-burgundy-primary/30",
        className,
      )}
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-burgundy-primary/10 text-burgundy-primary/80 transition-colors group-hover:bg-burgundy-primary/15 group-hover:text-burgundy-primary">
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-text-muted">{label}</span>
          {isCopyable && !isNA && (
            <button
              type="button"
              onClick={() => onCopy(value, label)}
              title={`Copy ${label}`}
              className="shrink-0 rounded p-0.5 text-text-muted opacity-0 transition-opacity hover:bg-white hover:text-burgundy-primary group-hover:opacity-100"
            >
              {isCopied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
            </button>
          )}
        </div>
        <div
          className={cn(
            "mt-0.5 break-words text-xs leading-snug",
            isMono && !isNA ? "font-mono font-bold tracking-tight" : "font-semibold",
            isNA ? "font-normal italic text-text-muted/75" : "text-text-primary",
            valueClassName,
          )}
        >
          {value}
        </div>
      </div>
    </div>
  );
};

export const StudentOverviewDossierCard: React.FC<StudentOverviewDossierCardProps> = ({ student, searchQuery = "" }) => {
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);
  const computedAge = useMemo(() => computeAge(student.dateOfBirth), [student.dateOfBirth]);

  const handleCopy = (value: string, label: string) => {
    if (!value || value === "N/A") return;
    navigator.clipboard.writeText(value);
    setCopiedLabel(label);
    toast.success(`${label} copied to clipboard`);
    setTimeout(() => {
      setCopiedLabel((prev) => (prev === label ? null : prev));
    }, 1800);
  };

  const infoFields: OverviewField[] = useMemo(
    () => [
      {
        label: "PASSPORT",
        value: student.passportNo || student.passportOrNric || "N/A",
        icon: CreditCard,
        isCopyable: true,
        isMono: true,
      },
      {
        label: "NEW PASSPORT",
        value: student.newPassport || "N/A",
        icon: User,
        isMono: true,
      },
      {
        label: "STUDENT ID",
        value: student.studentId || "N/A",
        icon: Hash,
        isCopyable: true,
        isMono: true,
      },
      {
        label: "DATE OF BIRTH",
        value: student.dateOfBirth || "N/A",
        icon: Calendar,
        isMono: true,
      },
      {
        label: "AGE",
        value: computedAge,
        icon: Calendar,
      },
      {
        label: "GENDER",
        value: student.gender || "N/A",
        icon: User,
      },
      {
        label: "NATIONALITY",
        value: student.nationality || "N/A",
        icon: Flag,
      },

      {
        label: "RESIDENTIAL STATUS",
        value: student.residentialStatus || "N/A",
        icon: Building2,
      },
      {
        label: "STUDENT TYPE",
        value: student.studentType || "International",
        icon: User,
      },
      {
        label: "INTAKE NAME",
        value: student.intakeName || "N/A",
        icon: Calendar,
        isMono: true,
      },
      {
        label: "GUARDIAN NAME",
        value: student.guardianName && student.guardianName.toLowerCase() !== "none" ? student.guardianName : "N/A",
        icon: User,
      },
      {
        label: "GUARDIAN EMAIL",
        value: student.guardianEmail || "N/A",
        icon: User,
      },
      {
        label: "GUARDIAN CONTACT NO.",
        value: student.guardianPhone || "N/A",
        icon: User,
      },
      {
        label: "EMERGENCY CONTACT NAME",
        value: student.emergencyContactName || "N/A",
        icon: Users,
      },
      {
        label: "EMERGENCY CONTACT NUMBER",
        value: student.emergencyContactPhone || "N/A",
        icon: Phone,
      },
      {
        label: "EMERGENCY CONTACT RELATIONSHIP",
        value: student.emergencyContactRelationship || "N/A",
        icon: Heart,
      },
      {
        label: "CLASS",
        value: student.class || "N/A",
        icon: GraduationCap,
      },
      {
        label: "FIN NO / STUDENT PASS HOLDER",
        value: student.finNumber || "N/A",
        icon: CreditCard,
        isCopyable: true,
        isMono: true,
      },
      {
        label: "STUDENT PASS EXP DATE",
        value: student.studentPassExpDate || "N/A",
        icon: Calendar,
        isMono: true,
      },
      {
        label: "STUDENT PASS COLLECTION DATE",
        value: student.studentPassCollectionDate || "N/A",
        icon: Calendar,
        isMono: true,
      },
      {
        label: "PASSPORT EXP DATE",
        value: student.passportExpDate || "N/A",
        icon: Calendar,
        isMono: true,
      },
      {
        label: "EMBARKMENT CARD EXP DATE",
        value: student.embarkmentCardExpDate || "N/A",
        icon: Calendar,
        isMono: true,
      },
      {
        label: "COURSE COMMENCEMENT DATE",
        value: student.commencementDate || "N/A",
        icon: Calendar,
        isMono: true,
      },
      {
        label: "COURSE COMPLETION DATE",
        value: student.completionDate || "N/A",
        icon: Calendar,
        isMono: true,
      },
      {
        label: "E-MAIL",
        value: student.email || "N/A",
        icon: Mail,
        isCopyable: true,
      },
      {
        label: "MOBILE",
        value: student.mobile || "N/A",
        icon: Smartphone,
        isMono: true,
      },
      {
        label: "SINGAPORE PHONE NUMBER",
        value: student.singaporePhone || student.phone || "N/A",
        icon: Phone,
        isCopyable: true,
        isMono: true,
      },
      {
        label: "HIGHEST ACADEMIC QUALIFICATION",
        value: student.highestQualification || "N/A",
        icon: GraduationCap,
      },
      {
        label: "PE COURSE TITLE",
        value: student.peCourseTitle || student.course || "N/A",
        icon: BookOpen,
      },
      {
        label: "IDENTITY / PASS TYPE",
        value: student.identityPassType || "N/A",
        icon: Shield,
      },
      {
        label: "STUDY MODE",
        value: student.studyMode || "N/A",
        icon: Clock,
      },
      {
        label: "COURSE DELIVERY MODE",
        value: student.courseDeliveryMode || "N/A",
        icon: Monitor,
      },
      {
        label: "APPLICATION DATE",
        value: student.applicationDate || "N/A",
        icon: User,
        isMono: true,
      },
      {
        label: "STUDENT STATUS",
        value: student.studentStatus || student.status || "N/A",
        icon: Bookmark,
      },
    ],
    [student, computedAge],
  );

  const filteredInfoFields = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return infoFields;
    return infoFields.filter((f) => f.label.toLowerCase().includes(q) || f.value.toLowerCase().includes(q));
  }, [infoFields, searchQuery]);

  const totalFeesNum = typeof student.totalFees === "number" ? student.totalFees : parseFloat(String(student.totalFees ?? 0)) || 0;
  const amountPaidNum = typeof student.amountPaid === "number" ? student.amountPaid : parseFloat(String(student.amountPaid ?? 0)) || 0;
  const pendingAmountNum = typeof student.pendingAmount === "number" ? student.pendingAmount : parseFloat(String(student.pendingAmount ?? 0)) || 0;
  const paymentPercentage = totalFeesNum > 0 ? Math.min(100, Math.round((amountPaidNum / totalFeesNum) * 100)) : 0;
  const paymentStatusRaw = (student.paymentStatus || "pending").toLowerCase();
  const paymentStatusLabel = paymentStatusRaw.replace(/^\w/, (c) => c.toUpperCase());

  return (
    <div className="divide-y divide-brand-border/60 overflow-hidden rounded-2xl border border-t-[3px] border-brand-border border-t-burgundy-primary bg-white shadow-card">
      {/* Section 1: Student Information */}
      <div className="p-5 sm:p-6">
        <SectionHeader
          icon={User}
          title="Student Information"
          badge={
            <span className="rounded-full border border-burgundy-primary/20 bg-burgundy-primary/5 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy-primary">
              {student.studentType || "International"}
            </span>
          }
        />

        {filteredInfoFields.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {filteredInfoFields.map((field) => (
              <DossierFieldRow
                key={field.label}
                {...field}
                copiedLabel={copiedLabel}
                onCopy={handleCopy}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-brand-border bg-brand-bg/30 py-8 text-center text-xs text-text-muted">
            No student information fields match &ldquo;{searchQuery}&rdquo;.
          </div>
        )}
      </div>

      {/* Section 2: Address & Academic Information */}
      <div className="p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          {/* Address (2 cols) */}
          <div className="lg:col-span-2">
            <SectionHeader
              icon={MapPin}
              title="Address"
              badge={
                student.country && (
                  <span className="rounded-full border border-brand-border bg-brand-bg/40 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                    {student.country}
                  </span>
                )
              }
            />
            <DossierFieldRow
              label="RESIDENTIAL / MAILING ADDRESS"
              value={`${student.address || "N/A"}${student.country ? `, ${student.country}` : ""}`}
              icon={MapPin}
              copiedLabel={copiedLabel}
              onCopy={handleCopy}
            />
          </div>

          {/* Academic Information (3 cols) */}
          <div className="lg:col-span-3">
            <SectionHeader
              icon={GraduationCap}
              title="Academic Information"
              badge={
                student.courseCode && (
                  <span className="rounded-full border border-burgundy-primary/20 bg-burgundy-primary/5 px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-burgundy-primary">
                    {student.courseCode}
                  </span>
                )
              }
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <DossierFieldRow
                label="COLLEGE"
                value={student.college || "N/A"}
                icon={Building2}
                copiedLabel={copiedLabel}
                onCopy={handleCopy}
              />
              <DossierFieldRow
                label="INTAKE"
                value={student.intake || "N/A"}
                icon={Calendar}
                copiedLabel={copiedLabel}
                onCopy={handleCopy}
              />
              <DossierFieldRow
                label="COURSE"
                value={student.course || "N/A"}
                icon={BookOpen}
                copiedLabel={copiedLabel}
                onCopy={handleCopy}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Personal Details & Representative & Agent */}
      <div className="p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
          {/* Representative & Agent (3 cols) */}
          <div className="lg:col-span-3">
            <SectionHeader
              icon={Briefcase}
              title="Representative & Agent"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DossierFieldRow
                label="REPRESENTATIVE"
                value={student.representative || "NONE"}
                icon={User}
                copiedLabel={copiedLabel}
                onCopy={handleCopy}
              />
              <DossierFieldRow
                label="AGENT"
                value={student.agent || "N/A"}
                icon={Briefcase}
                copiedLabel={copiedLabel}
                onCopy={handleCopy}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Payment Status */}
      <div className="p-5 sm:p-6">
        <SectionHeader
          icon={DollarSign}
          title="Payment Status"
          badge={
            <span
              className={cn(
                "rounded-full border px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                paymentStatusRaw === "paid"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : paymentStatusRaw === "partial"
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-rose-200 bg-rose-50 text-rose-700",
              )}
            >
              {paymentStatusLabel}
            </span>
          }
        />

        <div className="space-y-5">
          {/* Settlement Progress Bar */}
          <div className="rounded-xl border border-brand-border/60 bg-brand-bg/35 px-4 py-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-text-secondary">Settlement Progress</span>
              <span className="font-mono font-bold text-text-primary">{paymentPercentage}% Paid</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-brand-border">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${paymentPercentage}%` }}
              />
            </div>
          </div>

          {/* Fee Breakdown Items */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <DossierFieldRow
              label="TOTAL FEES"
              value={formatCurrency(totalFeesNum)}
              icon={DollarSign}
              isMono
              copiedLabel={copiedLabel}
              onCopy={handleCopy}
            />
            <DossierFieldRow
              label="AMOUNT PAID"
              value={formatCurrency(amountPaidNum)}
              icon={Check}
              isMono
              valueClassName="text-emerald-700"
              copiedLabel={copiedLabel}
              onCopy={handleCopy}
            />
            <DossierFieldRow
              label="PENDING AMOUNT"
              value={formatCurrency(pendingAmountNum)}
              icon={Clock}
              isMono
              valueClassName="text-rose-600"
              copiedLabel={copiedLabel}
              onCopy={handleCopy}
            />
            <DossierFieldRow
              label="PAYMENT STATUS"
              value={paymentStatusLabel}
              icon={Shield}
              valueClassName={paymentStatusRaw === "paid" ? "text-emerald-700" : paymentStatusRaw === "partial" ? "text-amber-700" : "text-rose-600"}
              copiedLabel={copiedLabel}
              onCopy={handleCopy}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
