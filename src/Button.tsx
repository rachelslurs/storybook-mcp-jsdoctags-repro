export interface ButtonProps {
  /** Button label text. */
  label: string;
  /** Visual size of the button. */
  size?: 'small' | 'medium' | 'large';
}

/**
 * A basic button.
 *
 * @deprecated Use `NewButton` from `@acme/ui` instead.
 */
export const Button = ({ label, size = 'medium' }: ButtonProps) => {
  return <button className={`btn btn-${size}`}>{label}</button>;
};
