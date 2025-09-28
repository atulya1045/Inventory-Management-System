import clsx from 'clsx'

const Card = ({ className, children, padding = true, shadow = true, ...props }) => {
  return (
    <div
      className={clsx(
        'bg-white rounded-xl border border-gray-200',
        shadow && 'shadow-sm hover:shadow-md transition-shadow duration-200',
        padding && 'p-6',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

const CardHeader = ({ className, children, ...props }) => {
  return (
    <div
      className={clsx('flex items-center justify-between mb-6', className)}
      {...props}
    >
      {children}
    </div>
  )
}

const CardTitle = ({ className, children, ...props }) => {
  return (
    <h3
      className={clsx('text-lg font-semibold text-gray-900', className)}
      {...props}
    >
      {children}
    </h3>
  )
}

const CardContent = ({ className, children, ...props }) => {
  return (
    <div className={clsx('', className)} {...props}>
      {children}
    </div>
  )
}

const CardFooter = ({ className, children, ...props }) => {
  return (
    <div
      className={clsx('flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-gray-200', className)}
      {...props}
    >
      {children}
    </div>
  )
}

Card.Header = CardHeader
Card.Title = CardTitle
Card.Content = CardContent
Card.Footer = CardFooter

export default Card
