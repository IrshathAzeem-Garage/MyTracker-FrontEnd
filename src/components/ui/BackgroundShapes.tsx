export interface BackgroundShapesProps {
  wide?: boolean;
}

export function BackgroundShapes({ wide = false }: BackgroundShapesProps) {
  return (
    <>
      <div
        aria-hidden="true"
        className="aurora"
        style={{
          top: '-80px',
          right: '-60px',
          width: '380px',
          height: '320px',
          background: '#9FD3BC',
        }}
      />
      <div
        aria-hidden="true"
        className="aurora"
        style={{
          bottom: '-90px',
          left: wide ? '180px' : '-120px',
          background: '#F3D9A4',
          animationDuration: '22s',
        }}
      />
    </>
  );
}
