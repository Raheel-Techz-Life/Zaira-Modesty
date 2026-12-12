'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  type AssistantChatMessage,
  type AssistantProductProposal,
  generateProductAssistantReply,
} from './actions/assistant';
import { createProduct, toggleProductPublished, updateProduct } from './actions/products';

type ConversationMessage = AssistantChatMessage & { proposal?: AssistantProductProposal | null };

const welcomeMessage: ConversationMessage = {
  role: 'assistant',
  content: 'Hi! Tell me what you would like to add or change. I will prepare a preview first; nothing changes until you confirm.',
};

function getMissingPublishDetails(proposal: AssistantProductProposal, hasNewPhoto: boolean) {
  const missing = [
    ['colour', proposal.color],
    ['pattern', proposal.pattern],
    ['material', proposal.fabric],
    ['styling guidance', proposal.wearInstructions],
    ['care instructions', proposal.careInstructions],
  ].filter(([, value]) => !value.trim()).map(([label]) => label);
  if (!hasNewPhoto && !proposal.existingImageAvailable) missing.push('a product photo');
  return missing;
}

export default function ProductAssistant({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<ConversationMessage[]>([welcomeMessage]);
  const [pendingProposal, setPendingProposal] = useState<AssistantProductProposal | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const missingPublishDetails = pendingProposal
    ? getMissingPublishDetails(pendingProposal, Boolean(selectedPhoto))
    : [];

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy || !configured) return;

    const nextMessages: ConversationMessage[] = [...messages, { role: 'user', content: text }];
    const context: AssistantChatMessage[] = nextMessages.slice(-16).map((message) => {
      const { proposal, ...chatMessage } = message;
      if (!proposal) return chatMessage;
      const { existingImageAvailable, currentPublished, ...proposalDetails } = proposal;
      const currentDraft = JSON.stringify({
        operation: proposalDetails.operation,
        productId: proposalDetails.productId,
        name: proposalDetails.name,
        slug: proposalDetails.slug,
        price: proposalDetails.price,
        compareAt: proposalDetails.compareAt,
        category: proposalDetails.category,
        description: proposalDetails.description.slice(0, 100),
        color: proposalDetails.color.slice(0, 50),
        pattern: proposalDetails.pattern.slice(0, 50),
        fabric: proposalDetails.fabric.slice(0, 80),
        wearInstructions: proposalDetails.wearInstructions.slice(0, 80),
        careInstructions: proposalDetails.careInstructions.slice(0, 80),
        tags: proposalDetails.tags.slice(0, 5).map((tag) => tag.slice(0, 30)),
        published: proposalDetails.published,
      });
      return {
        ...chatMessage,
        content: `${chatMessage.content.slice(0, 250)}\nCurrent draft: ${currentDraft}. Existing image: ${existingImageAvailable}. Current published status: ${currentPublished}.`,
      };
    });

    setMessages(nextMessages);
    setInput('');
    setPendingProposal(null);
    setSelectedPhoto(null);
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const response = await generateProductAssistantReply(context);
      setMessages([...nextMessages, {
        role: 'assistant',
        content: response.reply,
        proposal: response.proposal,
      }]);
      setPendingProposal(response.proposal);
    } catch (assistantError) {
      setError(assistantError instanceof Error ? assistantError.message : 'The assistant could not reply. Try again.');
    } finally {
      setBusy(false);
    }
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      event.target.value = '';
      setSelectedPhoto(null);
      setError('Choose a JPEG, PNG, or WebP photo up to 5 MB.');
      return;
    }
    setError('');
    setSelectedPhoto(file);
  }

  async function confirmProposal() {
    if (!pendingProposal || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const formData = new FormData();
      formData.set('name', pendingProposal.name);
      formData.set('slug', pendingProposal.slug);
      formData.set('price', String(pendingProposal.price));
      formData.set('compareAt', pendingProposal.compareAt === null ? '' : String(pendingProposal.compareAt));
      formData.set('category', pendingProposal.category);
      formData.set('description', pendingProposal.description);
      formData.set('color', pendingProposal.color);
      formData.set('pattern', pendingProposal.pattern);
      formData.set('fabric', pendingProposal.fabric);
      formData.set('wearInstructions', pendingProposal.wearInstructions);
      formData.set('careInstructions', pendingProposal.careInstructions);
      formData.set('tags', pendingProposal.tags.join(', '));
      formData.set('imageUrl', '');
      if (selectedPhoto) formData.set('imageFile', selectedPhoto);

      let productId: string;
      if (pendingProposal.operation === 'create') {
        productId = await createProduct(formData);
      } else {
        if (!pendingProposal.productId) throw new Error('Choose an item to update before confirming.');
        formData.set('id', pendingProposal.productId);
        await updateProduct(formData);
        productId = pendingProposal.productId;
      }

      if (pendingProposal.published !== pendingProposal.currentPublished) {
        try {
          await toggleProductPublished(productId, pendingProposal.published);
        } catch (publishError) {
          const reason = publishError instanceof Error ? publishError.message : 'the publication check failed';
          const result = `The product details were saved, but the store status was not changed: ${reason}`;
          setNotice(result);
          setPendingProposal(null);
          setSelectedPhoto(null);
          setMessages((current) => [
            ...current.map((message) => ({ ...message, proposal: null })),
            { role: 'assistant', content: result },
          ]);
          router.refresh();
          return;
        }
      }

      const status = pendingProposal.published
        ? pendingProposal.currentPublished ? 'Changes saved.' : 'Published to the store.'
        : pendingProposal.currentPublished ? 'Item taken off the store.' : 'Saved as a draft.';
      setNotice(status);
      setPendingProposal(null);
      setSelectedPhoto(null);
      setMessages((current) => [
        ...current.map((message) => ({ ...message, proposal: null })),
        { role: 'assistant', content: `Confirmed: ${status}` },
      ]);
      router.refresh();
    } catch (applyError) {
      setError(applyError instanceof Error ? applyError.message : 'The proposed change could not be applied.');
    } finally {
      setBusy(false);
    }
  }

  function discardProposal() {
    setPendingProposal(null);
    setSelectedPhoto(null);
    setNotice('');
    setMessages((current) => [...current, {
      role: 'assistant',
      content: 'Okay, I will not apply that suggestion. Tell me what you would like to change.',
    }]);
  }

  return (
    <section className="mt-5 border border-[#e8e2dc] bg-white">
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 p-5 text-left sm:p-6">
        <span>
          <span className="block font-serif text-xl">AI product assistant</span>
          <span className="mt-1 block text-[10px] text-[#8b8179]">Describe an item or change; review the proposal before it is applied.</span>
        </span>
        <span className="border border-[#e8ded4] bg-[#fbf8f3] px-3 py-2 text-[9px] uppercase tracking-[.12em] text-[#765746]">Chat and prepare</span>
      </button>
      {expanded && <div className="border-t border-[#eee8e2] p-4 sm:p-6">
        {!configured ? (
          <p className="border border-[#e6d3c7] bg-[#fff7f2] p-4 text-xs leading-5 text-[#765746]">
            Optional. To turn on the assistant, create a free API key at aistudio.google.com → <strong>Get API key</strong>, then add it in Vercel → Settings → Environment Variables as <code>GEMINI_API_KEY</code> (type <strong>Secret</strong>) and redeploy. The key stays on the server and is never sent to the browser.
          </p>
        ) : (
          <>
            <p className="mb-4 text-[10px] leading-5 text-[#786d64]">
              Your chat and product details are sent to the configured AI provider. Google AI Studio free-tier data may be used to improve Google products; the optional OpenAI provider may incur charges. Do not enter customer or confidential information. Photos are not sent to the AI. No catalogue change happens until you confirm the preview.
            </p>
            <div aria-live="polite" className="max-h-80 space-y-3 overflow-y-auto border border-[#eee8e2] bg-[#fcfaf8] p-3 sm:p-4">
              {messages.map((message, index) => (
                <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <p className={`max-w-[90%] whitespace-pre-wrap px-3 py-2 text-xs leading-5 ${message.role === 'user' ? 'bg-[#302823] text-white' : 'border border-[#e8e2dc] bg-white text-[#4c4039]'}`}>
                    {message.content}
                  </p>
                </div>
              ))}
              {busy && <p className="text-[10px] text-[#8b8179]">Working on your request…</p>}
            </div>

            {pendingProposal && (
              <section aria-label="Proposed product change" className="mt-4 border border-[#d9c7b8] bg-[#fffdfb] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[9px] uppercase tracking-[.15em] text-[#a26754]">
                      {pendingProposal.operation === 'create' ? 'New item proposal' : 'Item update proposal'}
                    </p>
                    <h3 className="mt-1 font-serif text-xl">{pendingProposal.name}</h3>
                    <p className="mt-1 text-[11px] text-[#786d64]">{pendingProposal.category} · ₹{pendingProposal.price.toLocaleString('en-IN')}</p>
                  </div>
                  <span className="bg-[#f4efe9] px-2 py-1 text-[8px] uppercase tracking-[.1em]">
                    {pendingProposal.published ? 'Will be published' : 'Will be saved as draft'}
                  </span>
                </div>
                {pendingProposal.compareAt !== null && <p className="mt-2 text-[10px] text-[#786d64]">Sale reference price: ₹{pendingProposal.compareAt.toLocaleString('en-IN')}</p>}
                <p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-[#4c4039]">{pendingProposal.description || 'No description provided.'}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[pendingProposal.color, pendingProposal.pattern, pendingProposal.fabric, ...pendingProposal.tags].filter(Boolean).map((detail, index) => (
                    <span key={`${detail}-${index}`} className="bg-[#f4efe9] px-2 py-1 text-[9px] text-[#786d64]">{detail}</span>
                  ))}
                </div>
                <div className="mt-3 grid gap-2 text-[10px] leading-5 text-[#786d64] sm:grid-cols-2">
                  <p><strong className="text-[#4c4039]">Wear / use:</strong> {pendingProposal.wearInstructions || 'Not added yet'}</p>
                  <p><strong className="text-[#4c4039]">Care:</strong> {pendingProposal.careInstructions || 'Not added yet'}</p>
                </div>
                <label className="mt-4 block text-[10px] leading-5 text-[#786d64]">
                  Optional product photo (JPEG, PNG or WebP; up to 5 MB). It uploads only after you confirm.
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} className="mt-2 block w-full text-xs file:mr-3 file:border-0 file:bg-[#eee5da] file:px-3 file:py-2" />
                </label>
                {selectedPhoto && <p className="mt-2 text-[10px] text-[#786d64]">Selected photo: {selectedPhoto.name}</p>}
                {pendingProposal.published && missingPublishDetails.length > 0 && (
                  <p role="alert" className="mt-3 border border-[#e6d3c7] bg-[#fff7f2] p-3 text-[10px] leading-5 text-[#765746]">
                    To publish, add {missingPublishDetails.join(', ')}. Ask me to update the proposal, then review it again.
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={confirmProposal}
                    disabled={busy || (pendingProposal.published && missingPublishDetails.length > 0)}
                    className="bg-[#302823] px-4 py-3 text-[9px] uppercase tracking-[.12em] text-white disabled:opacity-50"
                  >
                    {pendingProposal.published
                      ? pendingProposal.currentPublished ? 'Confirm changes' : 'Confirm and publish'
                      : pendingProposal.currentPublished ? 'Confirm and take offline' : 'Confirm and save draft'}
                  </button>
                  <button type="button" onClick={discardProposal} disabled={busy} className="border border-[#ded5cd] px-4 py-3 text-[9px] uppercase tracking-[.12em] disabled:opacity-50">
                    Discard suggestion
                  </button>
                </div>
              </section>
            )}

            <form onSubmit={sendMessage} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor="product-assistant-message">Message the product assistant</label>
              <textarea
                id="product-assistant-message"
                value={input}
                onChange={(event) => setInput(event.currentTarget.value)}
                maxLength={2000}
                rows={2}
                disabled={busy}
                placeholder="Example: Add a cotton hijab in sage green for ₹499. Use the Gift Hampers collection for bundles."
                className="min-w-0 flex-1 border border-[#ded5cd] bg-white p-3 text-xs leading-5 outline-none focus:border-[#9a6554] disabled:bg-[#f7f5f2]"
              />
              <button type="submit" disabled={busy || !input.trim()} className="bg-[#302823] px-5 py-3 text-[9px] uppercase tracking-[.12em] text-white disabled:opacity-50">
                {busy ? 'Please wait…' : 'Send'}
              </button>
            </form>
            {error && <p role="alert" className="mt-3 border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800">{error}</p>}
            {notice && <p role="status" className="mt-3 border border-[#d7e5d8] bg-[#f3f8f3] p-3 text-xs leading-5 text-[#47694d]">{notice}</p>}
          </>
        )}
      </div>}
    </section>
  );
}
