import React from 'react'

import RouteCard from '../ui/RouteCard'
import { TypesenseDocumentType } from '../../js/types'

type ClimbTemplateType = TypesenseDocumentType

interface SearchByNameTemplateProps {
  groupKey: string []
  hits: any[]
}
/**
 * Template for rendering indiviual search result item
 * @param param0
 * @returns
 */
export const SearchByNameTemplate = ({ groupKey, hits }: SearchByNameTemplateProps): JSX.Element => {
  return (
    <div>
      <ClimbTypesHeader typeKeys={groupKey} />
      <div>
        {hits.map(
          ({ document }) => <ClimbTemplate key={document.id} {...document} />
        )}
      </div>
    </div>
  )
}

const ClimbTypesHeader = ({ typeKeys }: { typeKeys: string[] }): JSX.Element =>
  (
    <div className='border-b border-gray-700 my-2.5'>
      <div className='flex space-x-2'>{typeKeys.map(item =>
        (<span key={item} className='uppercase font-bold'>{item}</span>))}
      </div>
    </div>)

/**
 * How to render individual climb in search results
 *
 */
const ClimbTemplate = (props: ClimbTemplateType): JSX.Element => {
  const { climbName, climbUUID, fa, disciplines, grade, safety, areaNames } = props
  const url = `/climb/${climbUUID}`
  return (
    <a href={url} className='py-2 block'>
      <RouteCard
        routeName={climbName}
        type={disciplines}
        yds={grade}
        safety={safety}
        fa={fa}
        pathTokens={areaNames}
      />
    </a>
  )
}
