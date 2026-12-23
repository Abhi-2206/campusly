import { Building2, GraduationCap, ShieldCheck } from 'lucide-react';
import type { PublicProfile } from '../api';

const roleBadgeStyles: Record<string, string> = {
  STUDENT: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  TEACHER: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  ADMIN: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

interface PublicProfileCardProps {
  profile: PublicProfile;
  onClick?: () => void;
}

export default function PublicProfileCard({ profile, onClick }: PublicProfileCardProps) {
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex w-full flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all dark:border-slate-800 dark:bg-slate-900 ${
        onClick
          ? 'cursor-pointer hover:border-indigo-300 hover:shadow-sm dark:hover:border-indigo-700'
          : ''
      }`}
    >
      <div className="flex items-start gap-3.5">
        {profile.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt={profile.name}
            className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
          />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-base font-bold text-white">
            {getInitials(profile.name) || 'U'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-semibold text-slate-900 dark:text-white">
              {profile.name}
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                roleBadgeStyles[profile.role] ?? ''
              }`}
            >
              {profile.role}
            </span>
          </div>

          {profile.department && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {profile.department.code} — {profile.department.name}
              </span>
            </p>
          )}

          {profile.role === 'STUDENT' && (profile.year || profile.semester || profile.section) && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
              <span>
                {[
                  profile.year ? `Year ${profile.year}` : null,
                  profile.semester ? `Sem ${profile.semester}` : null,
                  profile.section ? `Sec ${profile.section}` : null,
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </span>
            </p>
          )}

          {(profile.role === 'TEACHER' || profile.role === 'ADMIN') && profile.designation && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              <span>{profile.designation}</span>
            </p>
          )}
        </div>
      </div>

      <p className="line-clamp-3 text-sm text-slate-600 dark:text-slate-300">
        {profile.bio || 'No bio added yet.'}
      </p>
    </Wrapper>
  );
}
