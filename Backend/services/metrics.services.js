import { queryApi, bucket } from '../config/influxdb.js';

const queryInflux = async (fluxQuery) => {
  const results = [];
  for await (const { values, tableMeta } of queryApi.iterateRows(fluxQuery)) {
    const row = tableMeta.toObject(values);
    results.push({ time: row._time, value: row._value });
  }
  return results;
};

export const fetchAllDeviceMetrics = async (deviceId) => {
  // Five minutes of chart history. The frontend separately checks whether
  // the newest timestamp is fresh enough to call the agent online.
  const common = `
    |> range(start: -5m)
    |> filter(fn: (r) => r["device_id"] == "${deviceId}")
  `;

  const cpuQuery = `
    from(bucket: "${bucket}")
      ${common}
      |> filter(fn: (r) => r["_measurement"] == "cpu")
      |> filter(fn: (r) => r["_field"] == "usage_user")
      |> aggregateWindow(every: 10s, fn: mean, createEmpty: false)
      |> yield(name: "result")
  `;

  const memQuery = `
    from(bucket: "${bucket}")
      ${common}
      |> filter(fn: (r) => r["_measurement"] == "mem")
      |> filter(fn: (r) => r["_field"] == "used_percent")
      |> aggregateWindow(every: 10s, fn: mean, createEmpty: false)
      |> yield(name: "result")
  `;

  // diskio counters are cumulative. derivative converts them to bytes/sec;
  // summing read + write gives total throughput in MiB/s.
  const diskQuery = `
    from(bucket: "${bucket}")
      ${common}
      |> filter(fn: (r) => r["_measurement"] == "diskio")
      |> filter(fn: (r) => r["_field"] == "read_bytes" or r["_field"] == "write_bytes")
      |> derivative(unit: 1s, nonNegative: true)
      |> aggregateWindow(every: 10s, fn: mean, createEmpty: false)
      |> group(columns: ["_time"])
      |> sum(column: "_value")
      |> map(fn: (r) => ({ r with _value: r._value / 1048576.0 }))
      |> yield(name: "result")
  `;

  const [cpu, memory, disk] = await Promise.all([
    queryInflux(cpuQuery),
    queryInflux(memQuery),
    queryInflux(diskQuery),
  ]);

  return { cpu, memory, disk };
};
