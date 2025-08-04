export default function DesignArea({ coords }) {
  const { x, y, width, height } = coords;

  return (
    <div
      className="w-screen h-screen"
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: width,
        height: height,
        backgroundColor: "white",
      }}
    />
  );
}
