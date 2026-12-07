import { BadgeCheck, Clock3, FileText, XCircle } from 'lucide-react';

export const categories = ['Plumbing', 'Electrical', 'Cleaning', 'Painting', 'Carpentry', 'Appliance Repair', 'Beauty and Wellness', 'Home Maintenance', 'Pest Control', 'Other'];
export const emptyProvider = { phone: '', profilePhotoUrl: null, serviceCategories: [], skills: [], experience: '', bio: '', serviceLocation: {}, documents: [], applicationStatus: 'draft' };
export const statusMeta = {
 draft: { label: 'Draft', tone: 'neutral', icon: FileText, description: 'Your application is in progress.' },
 pending: { label: 'Pending', tone: 'warning', icon: Clock3, description: 'Your application is being reviewed by our team.' },
 approved: { label: 'Approved', tone: 'success', icon: BadgeCheck, description: 'You?re approved and ready to receive work.' },
 rejected: { label: 'Rejected', tone: 'danger', icon: XCircle, description: 'Review the requested changes and resubmit your application.' },
};
