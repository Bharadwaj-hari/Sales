interface TagProps {
  name: string;
  colorBase?: string; // e.g., 'red', 'green'
  bgIntensity?: string; // e.g., '200'
  textIntensity?: string; // e.g., '600'
  className?: string;
}

const Tag: React.FC<TagProps> = ({
  name,
  colorBase = 'gray',
  bgIntensity = '200',
  textIntensity = '700',
  className = ''
}) => {
  const bgColor = `bg-${colorBase}-${bgIntensity}`;
  const textColor = `text-${colorBase}-${textIntensity}`;

  return (
    <span className={`px-3 py-1 rounded-sm text-xs font-medium ${bgColor} ${textColor} ${className}`}>
      {name}
    </span>
  );
};

export default Tag;
