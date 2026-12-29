import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { FileInput } from '@astryxdesign/core/FileInput'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector } from '@astryxdesign/core/Selector'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { LoadError } from '../Page'
import { shopApi, shopQueries, type Requirements } from './api'

const MAX_FILE = 5 * 1024 * 1024
const FILES = '.pdf,.jpg,.jpeg,.png'
const LOOKS_LIKE: Record<string, string> = {
  pan: 'Like ABCDE1234F', aadhaar: '12 digits', gstin: '15 characters', udyam: 'Like UDYAM-MH-01-0000001',
  shop_licence: 'As printed on the certificate',
}
const options = (names: Record<string, string>, ids = Object.keys(names)) =>
  ids.map((value) => ({ value, label: names[value] }))

function Form({ rules }: { rules: Requirements }) {
  const queryClient = useQueryClient()
  const [text, setText] = useState({ name: '', contact: '', phone: '', id_number: '', proof_number: '' })
  const [type, setType] = useState(rules.types[0].id)
  const [idKind, setIdKind] = useState(Object.keys(rules.ids)[0])
  const [wantedProof, setProof] = useState('')
  const [idFile, setIdFile] = useState<File | null>(null)
  const [proofFile, setProofFile] = useState<File | null>(null)

  const accepted = rules.types.find(({ id }) => id === type)!.proofs
  const proof = accepted.includes(wantedProof) ? wantedProof : accepted[0]
  const field = (name: keyof typeof text) => ({
    htmlName: name, value: text[name], size: 'lg', width: '100%', isRequired: true,
    onChange: (value: string) => setText((old) => ({ ...old, [name]: value })),
  }) as const

  const send = useMutation({
    mutationFn: () => {
      const form = new FormData()
      for (const [name, value] of Object.entries({ ...text, type, id_kind: idKind, proof_kind: proof })) form.set(name, value)
      form.set('id_file', idFile!)
      form.set('proof_file', proofFile!)
      return shopApi.register(form)
    },
    onSuccess: (business) => queryClient.setQueryData(shopQueries.profile.queryKey, business),
  })
  const isComplete = Object.values(text).every((value) => value.trim()) && idFile && proofFile
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (isComplete && !send.isPending) send.mutate()
  }
  const file = (set: (file: File | null) => void) => (found: File | File[] | null) =>
    set(Array.isArray(found) ? (found[0] ?? null) : found)

  return (
    <Card padding={6}>
      <form className="register" onSubmit={submit} noValidate>
        <Heading level={2}>Your business</Heading>
        <div className="fields">
          <TextInput label="Business name" description="As it is on your registration" {...field('name')} />
          <Selector
            label="Kind of business" size="lg" value={type} onChange={(value) => value && setType(value)}
            options={rules.types.map(({ id, label }) => ({ value: id, label }))}
          />
          <TextInput label="Your name" autoComplete="name" {...field('contact')} />
          <TextInput label="Mobile number" type="tel" autoComplete="tel" {...field('phone')} />
        </div>

        <Heading level={2}>Who you are</Heading>
        <div className="fields">
          <Selector
            label="Identity document" size="lg" value={idKind} options={options(rules.ids)}
            onChange={(value) => value && setIdKind(value)}
          />
          <TextInput label={`${rules.ids[idKind]} number`} description={LOOKS_LIKE[idKind]} autoComplete="off" {...field('id_number')} />
          <FileInput
            label={`Photo or PDF of your ${rules.ids[idKind]}`} accept={FILES} maxSize={MAX_FILE} size="lg" isRequired
            value={idFile} onChange={file(setIdFile)} description="PDF, JPG or PNG, up to 5 MB"
          />
        </div>

        <Heading level={2}>Your registration</Heading>
        <div className="fields">
          <Selector
            label="Business proof" size="lg" value={proof} options={options(rules.proofs, accepted)}
            onChange={(value) => value && setProof(value)}
            description={accepted.length > 1 ? 'Any one of these' : 'Needed for this kind of business'}
          />
          <TextInput label="Registration number" description={LOOKS_LIKE[proof]} autoComplete="off" {...field('proof_number')} />
          <FileInput
            label="Photo or PDF of the certificate" accept={FILES} maxSize={MAX_FILE} size="lg" isRequired
            value={proofFile} onChange={file(setProofFile)} description="PDF, JPG or PNG, up to 5 MB"
          />
        </div>

        {send.error && <Banner status="error" title={send.error.message} />}
        <Text color="secondary">
          Our checking agent reads the documents on the store&rsquo;s own server, then a manager decides. Only the last four
          characters of your PAN or Aadhaar number are kept, and the copy of the card is deleted after the decision.
        </Text>
        <Button
          type="submit" variant="primary" size="lg" isDisabled={!isComplete} isLoading={send.isPending}
          label="Send for approval"
        />
        {send.isPending && <Text color="secondary" role="status">Reading your documents. This can take half a minute.</Text>}
      </form>
    </Card>
  )
}

export function RegisterForm() {
  const rules = useQuery(shopQueries.requirements)
  if (rules.data) return <Form rules={rules.data} />
  return rules.error ? <LoadError what="the form" error={rules.error} /> : <Skeleton height={480} />
}
