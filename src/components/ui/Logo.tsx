export interface LogoProps {
  size?: number;
  kind?: 'icon' | 'full';
  variant?: 'color' | 'on-dark' | 'mono';
  className?: string;
}

export function Logo({
  size = 34,
  kind = 'icon',
  className = '',
}: LogoProps) {
  const src = kind === 'full' ? '/locked-in-logo.svg' : '/locked-in-icon-nobg.svg';

  return (
    <img
      src={src}
      alt="Locked In"
      style={
        kind === 'full'
          ? { height: size, width: 'auto' }
          : { width: size, height: size }
      }
      className={['block shrink-0 object-contain select-none', className]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
