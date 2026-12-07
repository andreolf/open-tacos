'use client'
import { useState } from 'react'
import { ClimbList, SortOption } from '@/app/(default)/editArea/[slug]/general/components/climb/ClimbListForm'
import { AreaType } from '@/js/types'

interface SortControlProps {
  sortBy: SortOption
  onSortChange: (sort: SortOption) => void
}

const SortControl: React.FC<SortControlProps> = ({ sortBy, onSortChange }) => {
  return (
    <div className='flex items-center gap-2 text-sm'>
      <span className='text-secondary'>Sort:</span>
      <div className='join'>
        <button
          className={`join-item btn btn-xs ${sortBy === 'left-to-right' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => { onSortChange('left-to-right') }}
        >
          Default
        </button>
        <button
          className={`join-item btn btn-xs ${sortBy === 'name' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => { onSortChange('name') }}
        >
          Name
        </button>
        <button
          className={`join-item btn btn-xs ${sortBy === 'grade' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => { onSortChange('grade') }}
        >
          Grade
        </button>
      </div>
    </div>
  )
}

/**
 * Climb list section
 */
export const ClimbListSection: React.FC<{ area: AreaType, editMode?: boolean }> = ({ area, editMode = false }) => {
  const { uuid, gradeContext, climbs, metadata } = area
  const [sortBy, setSortBy] = useState<SortOption>('left-to-right')

  if (!metadata.leaf) return null

  return (
    <section className='w-full'>
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-3'>
          <h3 className='flex items-center gap-4'>{climbs.length} Climbs</h3>
          {!editMode && climbs.length > 0 && <SortControl sortBy={sortBy} onSortChange={setSortBy} />}
        </div>
        {/* Already in the edit dashboard. Don't show the button */}
        {!editMode &&
          <div className='flex items-center gap-2'>
            <a href={`/editArea/${uuid}/manageClimbs`} className='btn btn-sm btn-accent btn-outline'>
              Add Climbs
            </a>
          </div>}
      </div>

      <hr className='mt-2 mb-6 border-2 border-base-content' />

      <ClimbList gradeContext={gradeContext} areaMetadata={metadata} climbs={climbs} editMode={editMode} sortBy={sortBy} />
    </section>
  )
}
