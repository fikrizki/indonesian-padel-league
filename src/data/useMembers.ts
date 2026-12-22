import { useCallback, useEffect, useState } from 'react';
import { listMembers, saveMember, setMemberRole, type Member, type MemberProblem, type Role } from './db';

/** The list of users with access, and the ways a superadmin can change it. */
export function useMembers() {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [problem, setProblem] = useState<MemberProblem | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const result = await listMembers();
    if (Array.isArray(result)) setMembers(result);
    else setProblem(result);
  }, []);
  useEffect(() => void load(), [load]);

  const run = async (change: Promise<MemberProblem | null>) => {
    setBusy(true);
    setProblem(null);
    const failed = await change.catch((): MemberProblem => 'offline');
    if (failed) setProblem(failed);
    await load();
    setBusy(false);
    return !failed;
  };

  return {
    members, problem, busy,
    add: (email: string, password: string, role: Member['role']) => run(saveMember(email, password, role)),
    setRole: (id: string, role: Role) => run(setMemberRole(id, role)),
  };
}
