set -euo pipefail

create_topic() {
  /opt/kafka/bin/kafka-topics.sh \
    --bootstrap-server kafka:9093 \
    --create \
    --if-not-exists \
    --topic "$1" \
    --partitions "$2" \
    --replication-factor 1 2>&1 | sed '/limitations in metric names/d'
}

keep_forever() {
  /opt/kafka/bin/kafka-configs.sh \
    --bootstrap-server kafka:9093 \
    --alter \
    --entity-type topics \
    --entity-name "$1" \
    --add-config retention.ms=-1
}

pids=()
for topic in orders.commands orders.events inventory.events payments.commands payments.events products.events; do
  if [[ "$topic" == *.events ]]; then
    { create_topic "$topic" 6 && keep_forever "$topic"; } &
  else
    create_topic "$topic" 6 &
  fi
  pids+=("$!")
  create_topic "$topic.dlq" 1 &
  pids+=("$!")
done

for pid in "${pids[@]}"; do
  wait "$pid"
done
