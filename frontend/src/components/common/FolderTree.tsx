import { useState } from 'react'
import { Folder, FolderOpen, Plus, Trash2, ChevronRight, ChevronDown } from 'lucide-react'
import clsx from 'clsx'

export interface FolderNode {
  id: number
  name: string
  parent_id: number | null
  folder_type: string
  children: FolderNode[]
}

interface FolderTreeProps {
  folders: FolderNode[]
  selectedId?: number | null
  onSelect?: (folder: FolderNode | null) => void
  onCreateFolder?: (parentId: number | null) => void
  onDeleteFolder?: (folder: FolderNode) => void
}

function FolderItem({
  folder,
  depth,
  selectedId,
  onSelect,
  onCreateFolder,
  onDeleteFolder,
}: {
  folder: FolderNode
  depth: number
  selectedId?: number | null
  onSelect?: (f: FolderNode | null) => void
  onCreateFolder?: (parentId: number | null) => void
  onDeleteFolder?: (f: FolderNode) => void
}) {
  const [expanded, setExpanded] = useState(true)
  const [hovered, setHovered] = useState(false)
  const hasChildren = folder.children && folder.children.length > 0
  const isSelected = selectedId === folder.id

  return (
    <div>
      <div
        className={clsx(
          'flex items-center gap-1 py-1 px-2 rounded-md cursor-pointer group transition-colors text-sm',
          isSelected
            ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
        )}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={() => onSelect?.(isSelected ? null : folder)}
      >
        <button
          onClick={(e) => { e.stopPropagation(); setExpanded(!expanded) }}
          className="w-4 h-4 flex items-center justify-center"
        >
          {hasChildren
            ? expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />
            : <span className="w-3" />
          }
        </button>
        {expanded && hasChildren ? (
          <FolderOpen size={14} className="text-primary-500 shrink-0" />
        ) : (
          <Folder size={14} className="text-gray-400 shrink-0" />
        )}
        <span className="flex-1 truncate">{folder.name}</span>
        {hovered && (
          <div className="flex items-center gap-0.5">
            <button
              onClick={(e) => { e.stopPropagation(); onCreateFolder?.(folder.id) }}
              className="p-0.5 hover:text-primary-600 dark:hover:text-primary-400"
              title="Nova pasta"
            >
              <Plus size={12} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDeleteFolder?.(folder) }}
              className="p-0.5 hover:text-red-500"
              title="Excluir pasta"
            >
              <Trash2 size={12} />
            </button>
          </div>
        )}
      </div>
      {expanded && hasChildren && (
        <div>
          {folder.children.map((child) => (
            <FolderItem
              key={child.id}
              folder={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
              onCreateFolder={onCreateFolder}
              onDeleteFolder={onDeleteFolder}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function FolderTree({
  folders,
  selectedId,
  onSelect,
  onCreateFolder,
  onDeleteFolder,
}: FolderTreeProps) {
  return (
    <div className="py-1">
      <div className="flex items-center justify-between px-2 py-1 mb-1">
        <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
          Pastas
        </span>
        <button
          onClick={() => onCreateFolder?.(null)}
          className="p-0.5 text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
          title="Nova pasta raiz"
        >
          <Plus size={14} />
        </button>
      </div>
      <div
        className={clsx(
          'flex items-center gap-1 py-1 px-2 rounded-md cursor-pointer text-sm mb-0.5',
          selectedId === null
            ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30'
            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
        )}
        onClick={() => onSelect?.(null)}
      >
        <Folder size={14} className="text-gray-400" />
        <span>Todos</span>
      </div>
      {folders.map((folder) => (
        <FolderItem
          key={folder.id}
          folder={folder}
          depth={0}
          selectedId={selectedId}
          onSelect={onSelect}
          onCreateFolder={onCreateFolder}
          onDeleteFolder={onDeleteFolder}
        />
      ))}
    </div>
  )
}
