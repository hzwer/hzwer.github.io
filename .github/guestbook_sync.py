import base64
from datetime import datetime, timedelta, timezone
import json
import re
import subprocess
import sys

OWNER = "MDQ6VXNlcjEwMTAzODU2"
DISCUSSION = "D_kwDOWo8moM4AszzJ"
API = "repos/hzwer/hzwer.github.io/contents/guestbook-data.json"
FIELDS = """id databaseId createdAt lastEditedAt bodyText isMinimized deletedAt
author { login ... on User { id } }
reactions(first:100, content:HEART) { nodes { createdAt user { id } } }"""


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


def approved(note, replies=()):
    if not note.get("author") or note["deletedAt"] or note["isMinimized"] or not note["bodyText"].strip():
        return False
    if owner(note):
        return True
    since = note["lastEditedAt"] or note["createdAt"]
    if any((heart["user"] or {}).get("id") == OWNER and heart["createdAt"] >= since
           for heart in note["reactions"]["nodes"]):
        return True
    return any(owner(reply) and not reply["isMinimized"] and not reply["deletedAt"]
               and reply["createdAt"] >= since for reply in replies)


def public_note(note):
    date = datetime.fromisoformat(note["createdAt"].replace("Z", "+00:00"))
    text = re.sub(r"[\w.+-]+@[\w.-]+\.\w+", "[邮箱已隐藏]", note["bodyText"].strip())
    text = re.sub(r"(?<!\d)1[3-9]\d{9}(?!\d)", "[号码已隐藏]", text)
    return dict(id=note["databaseId"], name=note["author"]["login"], owner=owner(note),
                date=date.astimezone(timezone(timedelta(hours=8))).isoformat(), text=text)


def snapshot():
    threads = []
    for note in pages(DISCUSSION, "comments", "Discussion"):
        replies = list(pages(note["id"], "replies", "DiscussionComment")) if note["replies"]["totalCount"] else []
        if not approved(note, replies):
            continue
        item = public_note(note)
        item["replies"] = sorted([public_note(reply) for reply in replies if approved(reply)],
                                 key=lambda reply: reply["date"])
        threads.append(item)
    return sorted(threads, key=lambda note: note["date"])


if __name__ == "__main__":
    threads = snapshot()
    print("Approved threads:", len(threads))
    if sys.argv[1:] == ["--publish"]:
        previous = github(API, "GET")
        if json.loads(base64.b64decode(previous["content"])) != threads:
            payload = json.dumps(threads, ensure_ascii=False, indent=2).encode()
            github(API, "PUT", branch="main", sha=previous["sha"],
                   message="Sync moderated guestbook", content=base64.b64encode(payload).decode())
