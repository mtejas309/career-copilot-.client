export interface KnowledgeDocument {
  original?: { name: string; size: number } | null
  id: number
  name: string
  kind: 'txt' | 'pdf' | 'docx'
  revision: number
  status: 'queued' | 'processing' | 'ready' | 'failed'
  createdAt: string
  _count: { chunks: number }
}

export interface DocumentAnswer {
  answer: string
  provider?: string
  sources: Array<
    Pick<KnowledgeDocument, 'name' | 'revision'> & {
      documentId: number
      quote: string
      position: number
    }
  >
}

export interface ProviderStatus {
  chatEnabled: boolean
  embeddingsEnabled: boolean
  providers: { name: string; chat: boolean; embeddings: boolean }[]
}

export type DocumentChange =
  { file: File; id: number | null; retry?: never } | { file?: never; id: number; retry?: boolean }
