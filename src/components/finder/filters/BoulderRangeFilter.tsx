import { useState, useCallback } from 'react'
import FilterPopover, { MinMax } from '../../ui/FilterPopover'
import BoulderRangeSlider, { BOULDER_DEFS } from '../../ui/BoulderRangeSlider'
import { useCragFiltersStore } from '../../../js/stores'
import TableView from '../../ui/TableView'

interface BoulderRangeFilterProps {
  isMobile?: boolean
}

/**
 * Boulder climb grade range selector
 */
const BoulderRangeFilter = ({ isMobile = true }: BoulderRangeFilterProps): JSX.Element => {
  const initialRange = useCragFiltersStore((state) => state.boulderRange)
  const [range, setRange] = useState(initialRange)
  const updateBoulderRange = useCragFiltersStore((state) => state.updateBoulderRange)

  const applyFn = useCallback((): void => {
    void updateBoulderRange(range)
  }, [range, updateBoulderRange]
  )

  const displayRange = useCragFiltersStore((state) => state.displayBoulderRange())
  return (
    <FilterPopover
      mobileLabel='V Grade'
      label={`${displayRange[0]} - ${displayRange[1]}`}
      shortHeader='Grade range'
      header='Select a grade range'
      minMax={
        <MinMax
          min={BOULDER_DEFS[range[0]].label}
          max={BOULDER_DEFS[range[1]].label}
        />
      }
      onApply={applyFn}
      isMobile={isMobile}
    >
      <TableView paddingClass={TableView.PADDING_MD}>
        <BoulderRangeSlider onChange={setRange} defaultValue={initialRange} />
      </TableView>
    </FilterPopover>
  )
}

export default BoulderRangeFilter
