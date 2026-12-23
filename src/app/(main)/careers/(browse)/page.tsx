import JobDetail from '@/components/careers/JobDetail';
import { JOBS } from '@/lib/jobs';

// Wide screens show the first role beside the list. Phones show the list alone.
export default function CareersPage() {
  return (
    <div className="hidden lg:block">
      <JobDetail job={JOBS[0]} />
    </div>
  );
}
