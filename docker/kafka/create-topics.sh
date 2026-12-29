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

pids=()
for topic in orders.events inventory.events payments.commands payments.events; do
  create_topic "$topic" 6 &
  pids+=("$!")
  create_topic "$topic.dlq" 1 &
  pids+=("$!")
done

for pid in "${pids[@]}"; do
  wait "$pid"
done
