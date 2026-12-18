import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import RangeEditor from '../components/RangeEditor';
import { Card, Chips, SaveBar, Button } from '../components/ui';
import { rangesAreValid, rangesToNumbers } from '../labels';
import { toast } from '../toast';

/**
 * Min and max for every kind: each item gets numbers between them every day. Numbers typed in for an item never
 * change when these do.
 */
export default function RangesScreen({ data, onSave }) {
  const [kind, setKind] = useState('short');
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(false);

  const meta = data.kinds.find((entry) => entry.kind === kind);
  const draft = drafts[kind] ?? data.settings.ranges[kind];
  const changedKinds = Object.keys(drafts);

  const save = async () => {
    setBusy(true);
    try {
      const ranges = Object.fromEntries(changedKinds.map((key) => [key, rangesToNumbers(drafts[key])]));
      await onSave({ ranges });
      setDrafts({});
      toast('Ranges saved');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Chips
        options={data.kinds.map((entry) => ({ value: entry.kind, label: drafts[entry.kind] ? `${entry.label} •` : entry.label }))}
        value={kind}
        onChange={setKind}
      />

      <Card
        title={`${meta.label}: daily ranges`}
        subtitle={kind === 'audience'
          ? 'The whole website, every day. Followers and splits are in the Audience tab.'
          : `Every ${meta.label.toLowerCase().replace(/s$/, '')} gets a number between min and max each day. Popular ones sit near max, new ones get a burst in their first days.`}
        action={(
          <Button tone="ghost" onClick={() => setDrafts((before) => ({ ...before, [kind]: data.defaults.ranges[kind] }))}>
            <RotateCcw className="h-4 w-4" /> Defaults
          </Button>
        )}
      >
        <RangeEditor kind={kind} ranges={meta.ranges} values={draft} onChange={(values) => setDrafts((before) => ({ ...before, [kind]: values }))} />
      </Card>

      <p className="px-1 text-xs font-medium text-slate-500">
        Items with their own ranges (set in Content) and numbers typed in by hand are not changed by these.
      </p>

      <SaveBar
        count={changedKinds.length}
        label={`Unsaved ranges: ${changedKinds.map((key) => data.kinds.find((entry) => entry.kind === key).label).join(', ')}`}
        onSave={save}
        onDiscard={() => setDrafts({})}
        busy={busy}
        disabled={!changedKinds.every((key) => rangesAreValid(drafts[key]))}
      />
    </div>
  );
}
