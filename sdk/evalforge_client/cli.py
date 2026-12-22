import argparse
import json
import sys
from .client import APIError, Client


def main():
    parser = argparse.ArgumentParser(prog="evalforge")
    parser.add_argument("--url", default="http://127.0.0.1:8000/api/v1")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("experiments")
    run = sub.add_parser("run")
    run.add_argument("--name", required=True)
    run.add_argument("--dataset", required=True)
    run.add_argument("--agent", action="append", required=True)
    run.add_argument("--allow-remote", action="store_true")
    for name in ("status", "results", "cancel"):
        p = sub.add_parser(name)
        p.add_argument("id")
    reg = sub.add_parser("regression")
    for name in (
        "baseline-experiment",
        "candidate-experiment",
        "baseline-agent",
        "candidate-agent",
    ):
        reg.add_argument("--" + name, required=True)
    reg.add_argument("--threshold", type=float, default=0.05)
    args = parser.parse_args()
    client = Client(args.url)
    try:
        if args.command == "experiments":
            result = client.request("/experiments")
        elif args.command == "run":
            result = client.run(args.name, args.agent, args.dataset, args.allow_remote)
        elif args.command == "status":
            result = client.request("/experiments/" + args.id)
        elif args.command == "results":
            result = client.results(args.id)
        elif args.command == "cancel":
            result = client.request("/experiments/" + args.id + "/cancel", {})
        else:
            result = client.regression(
                baseline_experiment_id=args.baseline_experiment,
                candidate_experiment_id=args.candidate_experiment,
                baseline_agent_id=args.baseline_agent,
                candidate_agent_id=args.candidate_agent,
                threshold=args.threshold,
            )
        print(json.dumps(result, indent=2))
        if args.command == "regression" and not result["passed"]:
            sys.exit(1)
    except APIError as exc:
        parser.exit(2, str(exc) + "\n")
