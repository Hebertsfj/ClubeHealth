import {backend} from '../auth';

export async function loadRunningProgress(accountId) {
  const {data,error}=await backend.from('running_progress').select('level,sample_count,avg_distance_m,avg_pace_sec_per_km').eq('user_id',accountId).maybeSingle();
  if(error)throw error;
  return data;
}

export async function recordRun({id,workout,finishedAt}) {
  const {data,error}=await backend.rpc('record_running_activity',{
    run_id:id,
    run_started_at:new Date(workout.startedAt).toISOString(),
    run_finished_at:finishedAt.toISOString(),
    run_distance_m:workout.meters,
    run_active_time_ms:workout.elapsedMs,
    run_route:workout.segments,
  });
  if(error)throw error;
  return data;
}
