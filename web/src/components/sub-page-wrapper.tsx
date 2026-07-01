import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import { type ComponentType } from 'react'
import { useNavigate } from '@/hooks/use-navigate'

export default function SubPageWrapper<T extends JSX.IntrinsicAttributes = object>(Component: ComponentType<T>) {
  return function WrappedComponent(props: T) {
    const navigate = useNavigate()

    return (
      <div className="space-y-4">
        <Button
          type="button"
          variant="ghost"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>
        <Component {...props} />
      </div>
    )
  }
}
