import base64
from datetime import datetime, timedelta, timezone
import json
import re
import subprocess
import sys

OWNER = "MDQ6VXNlcjEwMTAzODU2"
DISCUSSION = "D_kwDOWo8moM4AszzJ"
API = "repos/hzwer/hzwer.github.io/contents/guestbook-data.json"
FIELDS = """id databaseId createdAt bodyText isMinimized deletedAt
author { login ... on User { id } }"""


def github(endpoint, method, **data):
    return json.loads(subprocess.check_output(
        ["gh", "api", endpoint, "--method", method, "--input", "-"],
        input=json.dumps(data).encode()))


def pages(identifier, connection, node_type):
    query = """query($id:ID!,$cursor:String){
      node(id:$id){... on %s{%s(first:25,after:$cursor){
        pageInfo{hasNextPage endCursor} nodes{%s %s}
      }}}
    }""" % (node_type, connection, FIELDS,
             "replies { totalCount }" if connection == "comments" else "")
    cursor = None
    while True:
        result = github("graphql", "POST", query=query, variables={"id":identifier, "cursor":cursor})
        if result.get("errors"):
            raise RuntimeError("Incomplete response from GitHub")
        block = result["data"]["node"][connection]
        yield from block["nodes"]
        if not block["pageInfo"]["hasNextPage"]:
            break
        cursor = block["pageInfo"]["endCursor"]


def owner(note):
    return (note.get("author") or {}).get("id") == OWNER


def visible(note):
    return bool(note.get("author") and not note["deletedAt"] and not note["isMinimized"]
                and note["bodyText"].strip())


def public_note(note):
    date = datetime.fromisoformat(note["createdAt"].replace("Z", "+00:00"))
    text = re.sub(r"[\w.+-]+@[\w.-]+\.\w+", "[邮箱已隐藏]", note["bodyText"].strip())
    text = re.sub(r"(?<!\d)1[3-9]\d{9}(?!\d)", "[号码已隐藏]", text)
    return dict(id=note["databaseId"], name=note["author"]["login"], owner=owner(note),
                date=date.astimezone(timezone(timedelta(hours=8))).isoformat(), text=text)


def snapshot():
    threads = []
    for note in pages(DISCUSSION, "comments", "Discussion"):
        if not visible(note):
            continue
        replies = pages(note["id"], "replies", "DiscussionComment") if note["replies"]["totalCount"] else []
        item = public_note(note)
        item["replies"] = sorted([public_note(reply) for reply in replies if visible(reply)],
                                 key=lambda reply: reply["date"])
        threads.append(item)
    return sorted(threads, key=lambda note: note["date"])


if __name__ == "__main__":
    threads = snapshot()
    print("Public threads:", len(threads))
    if sys.argv[1:] == ["--publish"]:
        previous = github(API, "GET")
        if json.loads(base64.b64decode(previous["content"])) != threads:
            payload = json.dumps(threads, ensure_ascii=False, indent=2).encode()
            github(API, "PUT", branch="main", sha=previous["sha"],
                   message="Sync public guestbook", content=base64.b64encode(payload).decode())
