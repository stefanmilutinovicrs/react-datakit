import { Sparkline, type SparklineProps } from 'react-datakit/sparkline';

const styles = {
  root: 'overflow-visible text-teal-700 dark:text-teal-400 forced-colors:text-[CanvasText]',
  falling:
    'data-[trend=down]:text-rose-700 dark:data-[trend=down]:text-rose-400 forced-colors:data-[trend=down]:text-[CanvasText]',
  cell: 'h-6 w-24',
  card: 'h-12 w-full',
  area: 'fill-current opacity-15',
  line: 'fill-none stroke-current stroke-[1.5px] [stroke-linejoin:round]',
  bars: 'fill-current dark:opacity-80',
  marker: 'fill-none stroke-current stroke-[5px]',
};

type TrendSparklineProps = Pick<SparklineProps<number>, 'data'> & {
  label: string;
  size: 'cell' | 'card';
  bars?: boolean;
};

export function TrendSparkline({ data, label, size, bars = false }: TrendSparklineProps) {
  const className = `${styles.root} ${styles.falling} ${styles[size]}`;
  if (bars) {
    return (
      <Sparkline data={data} label={label} locale="en-US" xScale="band" className={className}>
        <Sparkline.Bars className={styles.bars} />
      </Sparkline>
    );
  }
  return (
    <Sparkline data={data} label={label} locale="en-US" className={className}>
      <Sparkline.Area className={styles.area} />
      <Sparkline.Line className={styles.line} />
      <Sparkline.Marker at="last" className={styles.marker} />
    </Sparkline>
  );
}
