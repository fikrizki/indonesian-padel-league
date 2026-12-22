import { clubLogo } from '../data/clubLogos';
import { shortTeam } from '../utils/statCard';

/** A club's logo beside its name, or its initials when SkorApp lists a club we have no logo for. */
export function ClubLogo({ teamId, name, large, className = 'w-12' }: {
  teamId: string;
  name: string;
  large?: boolean;
  className?: string;
}) {
  const src = clubLogo(teamId, large);
  const tile = `${className} aspect-4/3 shrink-0 rounded border border-line`;
  return src ? (
    <img src={src} alt="" width={320} height={240} className={`${tile} object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${tile} flex items-center justify-center bg-line text-sand text-xs font-bold`}>
      {shortTeam(name).slice(0, 2).toUpperCase()}
    </span>
  );
}
