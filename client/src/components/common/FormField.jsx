// Label + input/select/textarea + error message, used by every form in the app.
export default function FormField({
  label,
  name,
  error,
  hint,
  required = false,
  as = 'input',
  className = '',
  children,
  ...rest
}) {
  const Component = as;
  const id = `field-${name}`;

  return (
    <div className={`form-group ${className}`}>
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
          {required && <span className="required">*</span>}
        </label>
      )}
      <Component
        id={id}
        name={name}
        className={`form-control ${error ? 'is-invalid' : ''}`}
        aria-invalid={Boolean(error)}
        {...rest}
      >
        {children}
      </Component>
      {error ? <span className="form-error">{error}</span> : hint && <span className="form-hint">{hint}</span>}
    </div>
  );
}
