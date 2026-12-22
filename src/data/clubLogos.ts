/** Club logos as 4:3 tiles, one file per club id. The light ones keep their paper: most are black. */
const files = import.meta.glob<string>('../assets/clubs/*.jpg', { eager: true, import: 'default' });
const file = (name: string): string | undefined => files[`../assets/clubs/${name}.jpg`];

/** Below about 80 px a club may have a simpler `<id>-small` logo, when its thin lines would vanish. */
export const clubLogo = (teamId: string, large = false): string | undefined =>
  (large ? undefined : file(`${teamId}-small`)) ?? file(teamId);
