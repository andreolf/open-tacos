import { useState, useCallback } from 'react'
import FilterPopover, { MinMax } from '../../ui/FilterPopover'
import YDSRangeSlider, { YDS_DEFS } from '../../ui/YDSRangeSlider'
import { useCragFiltersStore } from '../../../js/stores'
import TableView from '../../ui/TableView'
interface YDSFilterProps {
  isMobile?: boolean
}

/**
 * Free climb grade range selector
 */
const YDSFilter = ({ isMobile = true }: YDSFilterProps): JSX.Element => {
  const initialRange = useCragFiltersStore((state) => state.freeRange)
  const [range, setRange] = useState(initialRange)
  const updateFreeRange = useCragFiltersStore((state) => state.updateFreeRange)

  const applyFn = useCallback((): void => {
    void updateFreeRange(range)
  }, [range, updateFreeRange]
  )

  const displayRange = useCragFiltersStore((state) => state.displayFreeRange())
  return (
    <FilterPopover
      mobileLabel='YDS'
      label={`${displayRange[0]} - ${displayRange[1]}`}
      shortHeader='Grade range'
      header='Select a grade range'
      minMax={
        <MinMax
          min={YDS_DEFS[range[0]].label}
          max={YDS_DEFS[range[1]].label}
        />
      }
      onApply={applyFn}
      isMobile={isMobile}
    >
      <TableView paddingClass={TableView.PADDING_MD}>
        <YDSRangeSlider onChange={setRange} defaultValue={initialRange} />
      </TableView>
    </FilterPopover>
  )
}

export default YDSFilter
