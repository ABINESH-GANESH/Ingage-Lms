import React from 'react';
import { DomainCourseFlowPage } from './DomainCourseFlowPage';
import { UserProfile } from '../types';

interface CoursesPageProps {
  onNavigate: (path: string, param?: string) => void;
  onShowToast?: (message: string) => void;
  currentUser?: UserProfile | null;
}

export function CoursesPage({ onNavigate, currentUser }: CoursesPageProps) {
  return <DomainCourseFlowPage onNavigate={onNavigate} currentUser={currentUser} />;
}
