import { db } from '../classes/Db.mjs'
import { SqlBuilder } from './SqlBuilder.mjs'
//import { Konsol } from '../classes/Konsol.mjs'
import { Konsol } from 'konsol'
import bcrypt from 'bcrypt'
import { KanbearRights } from '../classes/KanbearRights.mjs'
import { KanbearTokens } from '../classes/KanbearTokens.mjs'
import { REFERENCE, READ, WRITE, ISADMIN, DELETE } from '../classes/KanbearRightsCheckerFactory.mjs'


class UnifiedModel {

    //------------------------------------------------------------------------
    // Class to avoid having lots of individual models that have the same look
    // Setup in UnifiedController
    // params : params in the URL (ex :1 values in http://xx.yy/:1 )
    // body : body of the request, json format with fileds (columns !) values
    // Note : depending on the op: 
    //   -- id often in params, not always required
    //   -- body not always required
    //
    // db is the db wrapper for sqlite api
    // ------------------------------------------------------------------------

    static UnifiedModelOp = {}
    static {
        UnifiedModel.UnifiedModelOp['create'] = UnifiedModel.create
        UnifiedModel.UnifiedModelOp['createProjectAndSetRights'] = UnifiedModel.createProjectAndSetRights
        UnifiedModel.UnifiedModelOp['hashAndCreateUser'] = UnifiedModel.hashAndCreateUser
        UnifiedModel.UnifiedModelOp['getAll'] = UnifiedModel.getAll
        UnifiedModel.UnifiedModelOp['getById'] = UnifiedModel.getById
        UnifiedModel.UnifiedModelOp['getByForeignKey'] = UnifiedModel.getByForeignKey
        UnifiedModel.UnifiedModelOp['getProjectsRightsByUserid'] = UnifiedModel.getProjectsRightsByUserid
        UnifiedModel.UnifiedModelOp['getProjectsRightsByGroupid'] = UnifiedModel.getProjectsRightsByGroupid
        UnifiedModel.UnifiedModelOp['getWorkspacesRightsByUserid'] = UnifiedModel.getWorkspacesRightsByUserid
        UnifiedModel.UnifiedModelOp['getWorkspacesRightsByGroupid'] = UnifiedModel.getWorkspacesRightsByGroupid
        UnifiedModel.UnifiedModelOp['getRightsByUserid'] = UnifiedModel.getRightsByUserid
        UnifiedModel.UnifiedModelOp['getRightsByGroupid'] = UnifiedModel.getRightsByGroupid
        UnifiedModel.UnifiedModelOp['getRightsForUser'] = UnifiedModel.getRightsForUser
        UnifiedModel.UnifiedModelOp['update'] = UnifiedModel.update
        UnifiedModel.UnifiedModelOp['patch'] = UnifiedModel.patch
        UnifiedModel.UnifiedModelOp['delete'] = UnifiedModel.delete
        UnifiedModel.UnifiedModelOp['patchRights'] = UnifiedModel.patchRights
        UnifiedModel.UnifiedModelOp['deleteRights'] = UnifiedModel.deleteRights
        UnifiedModel.UnifiedModelOp['deleteProjectsRightsAndProject'] = UnifiedModel.deleteProjectsRightsAndProject
    }

    //------------------------------------------------------------------
    static create(table, req, opParms, callback) {
        const { sql, bindVariables } = new SqlBuilder().generateCreateStatement(table, req.body)
        db.run(sql, bindVariables, (res, httpCode) => {
            Konsol.log("UnifiedModel.create(), will call callback", "<res>", res)
            //res.lastInsertRowid ? callback(null, 201,res.lastInsertRowid) : callback(res, null)
            res.lastInsertRowid ? callback(null, 201, res) : callback(res, 500, null)
        });
    }
    //------------------------------------------------------------------
    static createProjectAndSetRights(table, req, opParms, callback) {
        const { sql, bindVariables } = new SqlBuilder().generateCreateStatement(table, req.body)
        db.run(sql, bindVariables, (res, httpCode) => {
            Konsol.log("UnifiedModel.createProjectsAndSetRights(), project created", "<res>", res)
            if (!res.lastInsertRowid) {
                callback(res, 500, null)
            }
            Konsol.log("UnifiedModel.createProjectsAndSetRights(), project right", "<kanbearKontex>", req.kanbearKontext.decodedToken)
            if (req.kanbearKontext.decodedToken.isAdmin === 0) {
                let rights = ISADMIN + REFERENCE + READ + WRITE + DELETE
                let userId = req.kanbearKontext.decodedToken.userId
                const giveRightsSql = `INSERT INTO projects_rights (user_id, project_id, rights) values (${userId},${res.lastInsertRowid},${rights})`
                Konsol.log("UnifiedModel.createProjectsAndSetRights(), project right", "<giveRights>", giveRightsSql)
                db.run(giveRightsSql, [], (res1, code) => {
                    Konsol.log("UnifiedModel.createProjectsAndSetRights(), project rights created", "<res>", res1, "code", code)
                    res.lastInsertRowid ? callback(null, 201, res) : callback(res, 500, null)
                })
            } else {
                Konsol.log("UnifiedModel.createProjectsAndSetRights(), no need to set rights")
                callback(null, 201, res)
            }
        })
    }


    //------------------------------------------------------------------
    static getProjectsRightsByUserid(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.getProjectsRightsByUserid()", "<params>", req.params)
        Konsol.log("UnifiedModel.getProjectsRightsByUserid()", "<body>", req.body)
        const sql = `SELECT r.id id,
                            r.owner_id owner_id,
                             r.owner_type owner_type,
                            r.project_id project_id,
                            r.rights rights,
                            p.name project_name
                        FROM projects_rights as r
                        LEFT JOIN projects as p
                            on p.id=r.project_id
                        WHERE r.owner_id = ${req.params["owner_id"]}
                        AND r.owner_type = 'user'
                        `

        Konsol.log("UnifiedModel.getProjectsRightsByUserid()", "<sql>", sql)

        db.all(sql, [], (err, httpCode, res) => {
            Konsol.log("UnifiedModel.getProjectsRightsByUserid()(), will call callback", "<res>", err)
            Konsol.log("UnifiedModel.getProjectsRightsByUserid()(), will call callback", "<res>", res)
            Konsol.log("UnifiedModel.getProjectsRightsByUserid()(), will call callback", "<httpCode>", httpCode)
            //res.lastInsertRowid ? callback(null, 201,res.lastInsertRowid) : callback(res, null)
            callback(null, 200, res)
        });
    }

    //------------------------------------------------------------------
    static getProjectsRightsByGroupid(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.getProjectsRightsByUserid()", "<params>", req.params)
        Konsol.log("UnifiedModel.getProjectsRightsByUserid()", "<body>", req.body)
        const sql = `SELECT r.id id,
                            r.owner_id owner_id,
                            r.owner_type owner_type,
                            r.project_id project_id,
                            r.rights rights,
                            p.name project_name
                        FROM projects_rights as r
                        LEFT JOIN projects as p
                            on p.id=r.project_id
                        WHERE r.owner_id = ${req.params["owner_id"]}
                        AND r.owner_type = 'group'
                        `

        Konsol.log("UnifiedModel.getProjectsRightsByUserid()", "<sql>", sql)

        db.all(sql, [], (err, httpCode, res) => {
            callback(null, 200, res)
        });
    }

    //------------------------------------------------------------------
    static getRightsByUserid(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.getRightsByUserid()", "<params>", req.params)
        Konsol.log("UnifiedModel.getRightsByUserid()", "<body>", req.body)
        const sql0 = `SELECT r.id id,
                            r.owner_id owner_id,
                            r.owner_type owner_type,
                            r.target_id target_id,
                            r.target_kind target_kind,
                            r.rights rights,
                            w.name workspace_name
                        FROM rights as r
                        LEFT JOIN workspaces as w
                            on w.id=r.target_id
                            LEFT JOIN projects as p
                            on p.id=r.target_id
                        WHERE r.owner_id = ${req.params["owner_id"]}
                        AND r.owner_type = 'user'
        `
        const sql = ` SELECT r.*, p.name AS target_name
             FROM rights r JOIN projects   p ON p.id = r.target_id
             WHERE r.target_kind = 'project'
           UNION ALL
           SELECT r.*, w.name AS target_name
             FROM rights r JOIN workspaces w ON w.id = r.target_id
            WHERE r.target_kind = 'workspace';
                    `
        Konsol.log("UnifiedModel.getRightsByUserid()", "<sql>", sql)
        db.all(sql, [], (err, httpCode, res) => {
            callback(null, 200, res)
        });



        //db.run(sql, [], callback)
    }

    //------------------------------------------------------------------
    static getWorkspacesRightsByUserid(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.getWorkspacesRightsByUserid()", "<params>", req.params)
        Konsol.log("UnifiedModel.getWorkspacesRightsByUserid()", "<body>", req.body)
        const sql = `SELECT r.id id,
                            r.owner_id owner_id,
                            r.owner_type owner_type,
                            r.workspace_id workspace_id,
                            r.rights rights,
                            w.name workspace_name
                        FROM workspaces_rights as r
                        LEFT JOIN workspaces as w
                            on w.id=r.workspace_id
                        WHERE r.user_id = ${req.params["owner_id"]}
                        AND r.owner_type = 'user'
                        `

        Konsol.log("UnifiedModel.getWorkspacesRightsByUserid()", "<sql>", sql)

        db.all(sql, [], (err, httpCode, res) => {
            callback(null, 200, res)
        });


        //db.run(sql, [], callback)
    }

    //------------------------------------------------------------------
    static getWorkspacesRightsByGroupid(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.getWorkspacesRightsByUserid()", "<params>", req.params)
        Konsol.log("UnifiedModel.getWorkspacesRightsByUserid()", "<body>", req.body)
        const sql = `SELECT r.id id,
                            r.owner_id owner_id,
                            r.owner_type owner_type,
                            r.workspace_id workspace_id,
                            r.rights rights,
                            w.name workspace_name
                        FROM workspaces_rights as r
                        LEFT JOIN workspaces as w
                            on w.id=r.workspace_id
                        WHERE r.user_id = ${req.params["owner_id"]}
                        AND r.owner_type = 'group'
                        `

        Konsol.log("UnifiedModel.getWorkspacesRightsByUserid()", "<sql>", sql)

        db.all(sql, [], (err, httpCode, res) => {
            callback(null, 200, res)
        });


        //db.run(sql, [], callback)
    }

    //------------------------------------------------------------------
    static hashAndCreateUser(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.hashAndCreateUser()", "<kanbearKontext>", req.kanbearKontext)
        Konsol.log("UnifiedModel.hashAndCreateUser()", "<passwd>", req.body.password)
        let isAdmin = req?.kanbearKontext?.decodedToken?.isAdmin ?? false
        if (isAdmin) {
            const hashedPassword = bcrypt.hashSync(req.body.password, 10)
            req.body.password = hashedPassword
            UnifiedModel.create(table, req, opParms, callback)
        } else {
            throw Error("Not admin")
        }
    }

    //------------------------------------------------------------------
    static hashAndPatchUser(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.hashAndPatchUser()", "<kanbearKontext>", req.kanbearKontext)
        Konsol.log("UnifiedModel.hashAndPatchUser()", "<passwd>", req.body.password)
        let isAdmin = req?.kanbearKontext?.decodedToken?.isAdmin ?? false
        if (isAdmin) {
            const hashedPassword = bcrypt.hashSync(req.body.password, 10)
            req.body.password = hashedPassword
            UnifiedModel.patch(table, req, opParms, callback)
        } else {
            throw Error("Not admin")
        }
    }

    //------------------------------------------------------------------
    static getRightsForUser(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.getRightsForUser()", "<id>", req.params["id"])
        let rights = new KanbearRights('user', req.params["id"]).load()
        callback(null, 200, rights)
    }

    //------------------------------------------------------------------
    static getAll(table, req, opParms, callback) {

        const { sql, bindVariables } = new SqlBuilder().generateGetStatement(table, req)
        //const sql = `SELECT * FROM ${table}`;
        Konsol.log("UnifiedModel.getAll()", "<table>", table, "<req.query>", req.query, "<sql>", sql)
        //console.log("UnifiedModel.getAll()XXXXX, <table>",table,"<req query>", req.query,"<sql>",sql)
        db.all(sql, bindVariables, callback);
    }

    //------------------------------------------------------------------
    static getById(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.getById()", "<params>", req.params, "<body>", req.body)
        // const { sql, bindVariables } = new SqlBuilder().generateGetStatement(table, req.params["id"], req.body)
        const sql = `SELECT * FROM ${table} WHERE id = ${req.params["id"]}`;
        db.get(sql, [], callback);
    }

    //------------------------------------------------------------------
    static getByForeignKey(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.getByForeignKey()", "<params>", req.params, "<opParms>", opParms, "<body>", req.body)

        // Let's asssume for now that req.params contains the foreign keys
        // Maybe  in req. body one day!
        let wheres = []
        Object.entries(req.params).forEach(([key, val]) => {
            wheres.push(`${key}=${val}`)

        })
        const where = wheres.join(' AND ')
        const sql = `SELECT * FROM ${table} WHERE ${where}`;
        db.all(sql, [], callback);
    }

    //------------------------------------------------------------------
    static update(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.update()", "<params>", req.params, "<body>", req.body)
        //const sql = `UPDATE ${table} SET name = ?, is_open = ? WHERE id = ?`;
        const { sql, bindVariables } = new SqlBuilder().generatePatchStatement(table, req.params["id"], req.body)
        db.run(sql, bindVariables, (res) => {
            Konsol.log("UnifiedModel.update() onRes fired, will call callback", "<res>", res)
            //res.lastInsertRowid != null ? callback(null, res.lastInsertRowid) : callback(res, null)
            res.lastInsertRowid != null ? callback(null, 200, res) : callback(res, 500, null)
        });
    }

    //------------------------------------------------------------------
    static patch(table, req, opParms, callback) {
        // const { name, is_open } = workspace;
        Konsol.log("UnifiedModel.patch(), <params>", req.params, "<body>", req.body)
        const { sql, bindVariables } = new SqlBuilder().generatePatchStatement(table, req.params["id"], req.body)
        db.run(sql, bindVariables, (res) => {
            Konsol.log("UnifiedModel.patch() fired, will call callback", "<res>", res)
            //res.lastInsertRowid != null ? callback(null, res.lastInsertRowid) : callback(res, null)
            res.lastInsertRowid != null ? callback(null, 200, res) : callback(res, 500, null)
        });
    }

    //------------------------------------------------------------------
    static patchRights(table, req, opParms, callback) {
        // const { name, is_open } = workspace;
        UnifiedModel.patch(table, req, opParms, callback)
        Konsol.log("UnifiedModel.patchRights(), <params>", req.params, "<body>", req.body)
        KanbearTokens.rightsModified()
    }
    //------------------------------------------------------------------
    static deleteRights(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.delete(), <params>", req.params, "<body>", req.body)
        //const sql = `DELETE FROM ${table} WHERE id = ${req.params["id"]}`;
        UnifiedModel.delete(table, req, opParms, callback)
        KanbearTokens.rightsModified()
    }


    //------------------------------------------------------------------
    static deleteProjectsRightsAndProject(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.deleteProjectsRightsAndProject(), <params>", req.params, "<body>", req.body)
        const sql = `DELETE FROM projects_rights WHERE project_id = ${req.params["id"]}`;
        //const { sql, bindVariables } = new SqlBuilder().generateDeleteStatement(table, req)
        db.run(sql, [], (res) => {
            Konsol.log("UnifiedModel.deleteProjectsRightsAndProject()  projects-rights", "<res>", res)
            //res.lastInsertRowid != null ? callback(null, res.lastInsertRowid) : callback(res, null)
            //res.lastInsertRowid != null ? callback(null, 204, res) : callback(res, 500, null)
            UnifiedModel.delete(table, req, opParms, callback);
        })

    }

    //------------------------------------------------------------------
    static delete(table, req, opParms, callback) {
        Konsol.log("UnifiedModel.delete(), <params>", req.params, "<body>", req.body)
        //const sql = `DELETE FROM ${table} WHERE id = ${req.params["id"]}`;
        const { sql, bindVariables } = new SqlBuilder().generateDeleteStatement(table, req)
        db.run(sql, [], (res) => {
            Konsol.log("UnifiedModel.delete()  fired, will call callback", "<res>", res)
            //res.lastInsertRowid != null ? callback(null, res.lastInsertRowid) : callback(res, null)
            res.lastInsertRowid != null ? callback(null, 204, res) : callback(res, 500, null)
        });
    }
}




export { UnifiedModel } 
